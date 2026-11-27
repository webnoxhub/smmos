"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const EDIT = ["owner", "admin", "editor"] as const;

export async function registerMedia(slug: string, file: { path: string; name: string; mime: string; size: number }) {
  const { workspace, user } = await requireWorkspace(slug, [...EDIT]);
  if (!file.path.startsWith(`${workspace.id}/`)) return { error: "Bad path" };
  const supabase = await createClient();
  const { error } = await supabase.from("media_assets").insert({
    workspace_id: workspace.id, path: file.path, name: file.name, mime: file.mime, size: file.size, uploaded_by: user.id,
  });
  if (error) return { error: error.message };
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "media.uploaded", details: { name: file.name } });
  revalidatePath(`/w/${slug}/media`);
  return {};
}

export async function deleteMedia(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, [...EDIT]);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const { data } = await supabase.from("media_assets").select("path,name").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!data) return;
  await supabase.storage.from("media").remove([data.path]);
  await supabase.from("media_assets").delete().eq("id", id).eq("workspace_id", workspace.id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "media.deleted", details: { name: data.name } });
  revalidatePath(`/w/${slug}/media`);
}
