import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdapter } from "./adapters";
import { notifyUser } from "@/lib/notify";

const MAX_ATTEMPTS = 5;
const BACKOFF_MIN = [1, 5, 15, 60, 180];

type Job = { id: string; workspace_id: string; content_id: string; account_id: string | null; platform: string; attempts: number };

async function setContentStatus(contentId: string) {
  const db = createAdminClient();
  const { data: jobs } = await db.from("publish_jobs").select("status").eq("content_id", contentId);
  if (!jobs?.length) return;
  const s = jobs.map((j) => j.status as string);
  let status: string;
  if (s.some((x) => x === "publishing")) status = "publishing";
  else if (s.some((x) => x === "queued" || x === "retry")) status = "scheduled";
  else if (s.some((x) => x === "failed")) status = "failed";
  else if (s.some((x) => x === "manual_required")) status = "manual_required";
  else status = "published";
  const { data: before } = await db.from("content_items").select("status,title,created_by").eq("id", contentId).maybeSingle();
  await db.from("content_items").update({ status, updated_at: new Date().toISOString() }).eq("id", contentId);
  if (before && before.status !== status) {
    if (status === "published") await notifyUser(before.created_by, "Post published", `"${before.title}" is published.`);
    if (status === "failed") await notifyUser(before.created_by, "Publishing failed", `"${before.title}" failed. Open Publishing to retry.`, "warning");
    if (status === "manual_required") await notifyUser(before.created_by, "Manual publishing required", `"${before.title}" needs to be posted by hand. Open Publishing.`, "warning");
  }
}
export { setContentStatus };

async function runJob(job: Job) {
  const db = createAdminClient();
  const log = (outcome: string, message?: string) =>
    db.from("publish_attempts").insert({ job_id: job.id, workspace_id: job.workspace_id, outcome, message: message ?? null });
  const fin = (patch: Record<string, unknown>) =>
    db.from("publish_jobs").update({ ...patch, locked_at: null, updated_at: new Date().toISOString() }).eq("id", job.id);

  const { data: variant } = await db.from("content_variants").select("caption, hashtags, media_ids").eq("content_id", job.content_id).eq("platform", job.platform).maybeSingle();
  const { data: account } = job.account_id
    ? await db.from("social_accounts").select("id, external_id, display_name, status, connected_via").eq("id", job.account_id).maybeSingle()
    : { data: null };

  const adapter = getAdapter(job.platform);
  if (!account || account.status !== "connected" || !adapter.canAutoPublish(account)) {
    await log("manual", "No connected account with API access. Publish manually.");
    await fin({ status: "manual_required", attempts: job.attempts + 1, last_error: null });
    return;
  }

  // Platforms download media from a link, so each file gets a private link that works for one hour.
  const media: { url: string; mime: string }[] = [];
  if (variant?.media_ids?.length) {
    const { data: m } = await db.from("media_assets").select("id, path, mime").in("id", variant.media_ids);
    const order = new Map<string, number>(variant.media_ids.map((id: string, n: number) => [id, n]));
    for (const x of (m ?? []).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))) {
      const { data: signed } = await db.storage.from("media").createSignedUrl(x.path, 3600);
      if (signed?.signedUrl) media.push({ url: signed.signedUrl, mime: x.mime });
    }
  }
  let result;
  try {
    result = await adapter.publish({ platform: job.platform, caption: variant?.caption ?? "", hashtags: variant?.hashtags ?? "", media, account });
  } catch (e) {
    result = { kind: "temporary" as const, message: e instanceof Error ? e.message : "Unknown error" };
  }

  const attempts = job.attempts + 1;
  if (result.kind === "published") {
    await log("published", result.externalId);
    await fin({ status: "published", attempts, external_post_id: result.externalId, last_error: null });
  } else if (result.kind === "temporary") {
    await log("temporary_error", result.message);
    if (attempts >= MAX_ATTEMPTS) await fin({ status: "failed", attempts, last_error: result.message });
    else await fin({ status: "retry", attempts, last_error: result.message, run_at: new Date(Date.now() + BACKOFF_MIN[attempts - 1] * 60000).toISOString() });
  } else if (result.kind === "needs_action") {
    await log("needs_action", result.message);
    await fin({ status: "failed", attempts, last_error: result.message });
    if (account) await db.from("social_accounts").update({ status: "reconnect_required" }).eq("id", account.id);
  } else {
    await log("manual", result.message);
    await fin({ status: "manual_required", attempts, last_error: null });
  }
}

/** Claims due jobs one by one so two workers never take the same job, runs them, then updates each post. */
export async function processDue(opts: { contentId?: string; limit?: number } = {}) {
  const db = createAdminClient();
  let q = db.from("publish_jobs").select("id").in("status", ["queued", "retry"]).lte("run_at", new Date().toISOString()).order("run_at").limit(opts.limit ?? 20);
  if (opts.contentId) q = q.eq("content_id", opts.contentId);
  const { data: due } = await q;
  const touched = new Set<string>();
  let done = 0;
  for (const d of due ?? []) {
    const { data: claimed } = await db.from("publish_jobs")
      .update({ status: "publishing", locked_at: new Date().toISOString() })
      .eq("id", d.id).in("status", ["queued", "retry"]).select("id, workspace_id, content_id, account_id, platform, attempts").maybeSingle();
    if (!claimed) continue;
    await runJob(claimed as Job);
    touched.add(claimed.content_id);
    done++;
  }
  for (const id of touched) await setContentStatus(id);
  return done;
}

/** Jobs stuck in publishing for over 10 minutes go back to the queue. */
export async function releaseStuck() {
  const db = createAdminClient();
  await db.from("publish_jobs").update({ status: "retry", locked_at: null })
    .eq("status", "publishing").lt("locked_at", new Date(Date.now() - 10 * 60000).toISOString());
}
