"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { PLATFORMS } from "@/lib/platforms";

export async function createWorkspace(_: { error?: string }, form: FormData) {
  await requireUser();
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Enter a workspace name." };
  const valid = PLATFORMS.map((p) => p.id as string);
  const platforms = form.getAll("platforms").map(String).filter((p) => valid.includes(p));
  const base = slugify(name) || "workspace";
  const supabase = await createClient();
  for (let i = 0; i < 5; i++) {
    const slug = i === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { error } = await supabase.rpc("create_workspace", { p_name: name, p_slug: slug, p_platforms: platforms });
    if (!error) redirect(`/w/${slug}`);
    if (!error?.message?.includes("duplicate")) return { error: error?.message ?? "Could not create workspace." };
  }
  return { error: "Could not create a unique link. Try another name." };
}
