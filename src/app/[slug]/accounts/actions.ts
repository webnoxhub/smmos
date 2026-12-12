"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { enablePlatforms } from "@/lib/enable-platform";
import { PLATFORMS } from "@/lib/platforms";

export async function addAccount(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  const platform = String(form.get("platform") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (!PLATFORMS.some((p) => p.id === platform)) return { error: "Unknown platform." };
  if (name.length < 2) return { error: "Enter the page or profile name." };
  const supabase = await createClient();
  // Added by hand, so there is no API link. It stays "Not approved" and its posts need manual publishing.
  const { error } = await supabase.from("social_accounts").insert({ workspace_id: workspace.id, platform, display_name: name, status: "not_approved", connected_via: "manual", created_by: user.id });
  if (error) return { error: error.message };
  await enablePlatforms(workspace.id, [platform]);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "account.added", details: { platform, name } });
  revalidatePath(`/${slug}`, "layout");
}

export async function removeAccount(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("social_accounts").delete().eq("id", id).eq("workspace_id", workspace.id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "account.removed", details: { id } });
  revalidatePath(`/${slug}`, "layout");
}
