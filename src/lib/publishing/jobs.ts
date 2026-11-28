import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Create one independent job per platform and account for a post. Existing jobs are never duplicated. */
export async function createJobs(workspaceId: string, contentId: string, runAt: string) {
  const db = createAdminClient();
  const { data: variants } = await db.from("content_variants").select("platform, account_ids").eq("content_id", contentId).eq("workspace_id", workspaceId);
  const rows: { workspace_id: string; content_id: string; platform: string; account_id: string | null; run_at: string }[] = [];
  for (const v of variants ?? []) {
    const ids: (string | null)[] = v.account_ids?.length ? v.account_ids : [null];
    for (const id of ids) rows.push({ workspace_id: workspaceId, content_id: contentId, platform: v.platform, account_id: id, run_at: runAt });
  }
  if (!rows.length) return;
  await db.from("publish_jobs").upsert(rows, { onConflict: "content_id,platform,account_id", ignoreDuplicates: true });
}

/** Remove jobs that have not been sent yet, for example when a post is edited. Sent jobs stay. */
export async function clearUnsentJobs(contentId: string) {
  const db = createAdminClient();
  await db.from("publish_jobs").delete().eq("content_id", contentId).in("status", ["queued", "retry", "manual_required"]).eq("published_manually", false);
}
