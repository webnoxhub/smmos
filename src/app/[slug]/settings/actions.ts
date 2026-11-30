"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cleanSlug, slugError } from "@/lib/slug";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PLATFORMS } from "@/lib/platforms";

export async function setTimezone(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  const tz = String(form.get("timezone") ?? "");
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    return;
  }
  const supabase = await createClient();
  await supabase.from("workspaces").update({ timezone: tz }).eq("id", workspace.id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "workspace.timezone_changed", details: { timezone: tz } });
  revalidatePath(`/${slug}`, "layout");
}

export async function updateWorkspace(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  if (name.length < 2) return { error: "Enter a workspace name." };
  const valid = PLATFORMS.map((p) => p.id as string);
  const platforms = form.getAll("platforms").map(String).filter((p) => valid.includes(p));
  const newSlug = cleanSlug(String(form.get("slug") ?? slug));
  if (newSlug !== workspace.slug) {
    const bad = slugError(newSlug);
    if (bad) return { error: bad };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("workspaces").update({ name, slug: newSlug, enabled_platforms: platforms }).eq("id", workspace.id);
  if (error) return { error: /duplicate|unique/i.test(error.message) ? "That address is already taken. Choose another." : error.message };
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "workspace.updated", details: { name, platforms, slug: newSlug } });
  revalidatePath(`/${slug}`, "layout");
  if (newSlug !== workspace.slug) redirect(`/${newSlug}/settings`);
}
