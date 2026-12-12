import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Connecting an account turns its platform on for the workspace, so nobody has to switch it on first. */
export async function enablePlatforms(workspaceId: string, platforms: string[]) {
  if (!platforms.length) return;
  const db = createAdminClient();
  const { data } = await db.from("workspaces").select("enabled_platforms").eq("id", workspaceId).maybeSingle();
  const merged = [...new Set([...(data?.enabled_platforms ?? []), ...platforms])];
  await db.from("workspaces").update({ enabled_platforms: merged }).eq("id", workspaceId);
}
