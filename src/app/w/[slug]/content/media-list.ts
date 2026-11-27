import type { SupabaseClient } from "@supabase/supabase-js";

export async function loadMedia(supabase: SupabaseClient, workspaceId: string) {
  const { data: items } = await supabase.from("media_assets").select("id,path,name,mime").eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(200);
  if (!items?.length) return [];
  const { data: signed } = await supabase.storage.from("media").createSignedUrls(items.map((i) => i.path), 3600);
  const urls = new Map<string, string | null>((signed ?? []).map((s) => [s.path ?? "", s.signedUrl]));
  return items.map((i) => ({ id: i.id as string, name: i.name as string, mime: i.mime as string, url: urls.get(i.path) ?? null }));
}
