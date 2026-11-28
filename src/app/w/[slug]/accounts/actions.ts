"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function addAccount(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  const platform = String(form.get("platform") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (!workspace.enabled_platforms.includes(platform) || name.length < 2) return;
  const supabase = await createClient();
  // Added by hand, so there is no API link. It stays "Not approved" and posts need manual publishing.
  await supabase.from("social_accounts").insert({ workspace_id: workspace.id, platform, display_name: name, status: "not_approved", connected_via: "manual", created_by: user.id });
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "account.added", details: { platform, name } });
  revalidatePath(`/w/${slug}/accounts`);
}

export async function removeAccount(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("social_accounts").delete().eq("id", id).eq("workspace_id", workspace.id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "account.removed", details: { id } });
  revalidatePath(`/w/${slug}/accounts`);
}
