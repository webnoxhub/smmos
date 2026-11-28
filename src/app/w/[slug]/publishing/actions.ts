"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { processDue, setContentStatus } from "@/lib/publishing/worker";

const EDIT = ["owner", "admin", "editor"] as const;

/** The person confirms they posted it themselves. Shown as "Published manually". */
export async function markPublishedManually(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, [...EDIT]);
  const id = String(form.get("id") ?? "");
  const db = createAdminClient();
  const { data: job } = await db.from("publish_jobs").select("id,content_id,status,platform").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!job || job.status !== "manual_required") return;
  await db.from("publish_jobs").update({ status: "published", published_manually: true, updated_at: new Date().toISOString() }).eq("id", id);
  await db.from("publish_attempts").insert({ job_id: id, workspace_id: workspace.id, outcome: "manual_confirmed", message: `Confirmed by ${user.email}` });
  await db.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "publish.manual_confirmed", details: { platform: job.platform } });
  await setContentStatus(job.content_id);
  revalidatePath(`/w/${slug}`, "layout");
}

export async function retryJob(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, [...EDIT]);
  const id = String(form.get("id") ?? "");
  const db = createAdminClient();
  const { data: job } = await db.from("publish_jobs").select("id,content_id,status").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!job || job.status !== "failed") return;
  await db.from("publish_jobs").update({ status: "retry", attempts: 0, run_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id);
  await db.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "publish.retry", details: { id } });
  await processDue({ contentId: job.content_id });
  revalidatePath(`/w/${slug}`, "layout");
}
