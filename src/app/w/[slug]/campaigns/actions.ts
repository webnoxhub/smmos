"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const EDIT = ["owner", "admin", "editor"] as const;

export async function addCampaign(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, [...EDIT]);
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) return { error: "Enter a campaign name." };
  const supabase = await createClient();
  const { error } = await supabase.from("campaigns").insert({ workspace_id: workspace.id, name, created_by: user.id });
  if (error) return { error: error.message };
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "campaign.created", details: { name } });
  revalidatePath(`/w/${slug}/campaigns`);
}

export async function deleteCampaign(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, [...EDIT]);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("campaigns").delete().eq("id", id).eq("workspace_id", workspace.id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "campaign.deleted", details: { id } });
  revalidatePath(`/w/${slug}/campaigns`);
}
