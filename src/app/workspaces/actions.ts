"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMaster } from "@/lib/auth";
import { cleanSlug, slugError } from "@/lib/slug";
import { PLATFORMS } from "@/lib/platforms";

// Only the master creates workspaces. The database checks this too.
export async function createWorkspace(_: { error?: string }, form: FormData) {
  await requireMaster();
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  if (name.length < 2) return { error: "Enter a workspace name." };
  const slug = cleanSlug(String(form.get("slug") ?? ""));
  const bad = slugError(slug);
  if (bad) return { error: bad };
  const valid = PLATFORMS.map((p) => p.id as string);
  const platforms = form.getAll("platforms").map(String).filter((p) => valid.includes(p));
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_workspace", { p_name: name, p_slug: slug, p_platforms: platforms });
  if (error) return { error: /duplicate|unique/i.test(error.message) ? "That address is already taken. Choose another." : error.message };
  redirect(`/${slug}`);
}
