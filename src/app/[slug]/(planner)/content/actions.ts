"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PLATFORMS } from "@/lib/platforms";
import { localToUtc } from "@/lib/utils";
import { createJobs, clearUnsentJobs } from "@/lib/publishing/jobs";
import { processDue } from "@/lib/publishing/worker";
import { notifyUser } from "@/lib/notify";

export type VariantInput = { platform: string; caption: string; hashtags: string; media_ids: string[]; account_ids?: string[] };
export type SavePayload = {
  id?: string;
  title: string;
  scheduled_local: string;
  needs_approval: boolean;
  campaign_id?: string | null;
  variants: VariantInput[];
  intent: "draft" | "submit" | "now";
};

export async function saveContent(slug: string, p: SavePayload): Promise<{ error?: string }> {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const variants = p.variants.filter((v) => PLATFORMS.some((x) => x.id === v.platform));
  // The title is only a label for lists. If none is given, it comes from the first words of the post.
  const firstText = variants.map((v) => v.caption.trim()).find(Boolean) ?? "";
  const title = p.title.trim() || (firstText ? firstText.replace(/\s+/g, " ").slice(0, 60) : "Untitled post");
  for (const v of variants) {
    const max = PLATFORMS.find((x) => x.id === v.platform)!.max;
    if (v.caption.length > max) return { error: `${v.platform}: caption is over ${max} characters.` };
  }
  const sending = p.intent !== "draft";
  if (sending && !variants.some((v) => v.caption.trim() || v.media_ids.length)) return { error: "Write something or add an image first." };
  if (sending && !variants.some((v) => (v.account_ids ?? []).length)) return { error: "Choose at least one account to post to." };

  const supabase = await createClient();
  const mediaIds = [...new Set(variants.flatMap((v) => v.media_ids))];
  if (mediaIds.length) {
    const { data } = await supabase.from("media_assets").select("id").eq("workspace_id", workspace.id).in("id", mediaIds);
    if ((data?.length ?? 0) !== mediaIds.length) return { error: "Some media was not found." };
  }

  let campaign_id: string | null = null;
  if (p.campaign_id) {
    const { data: camp } = await supabase.from("campaigns").select("id").eq("id", p.campaign_id).eq("workspace_id", workspace.id).maybeSingle();
    if (!camp) return { error: "Campaign not found." };
    campaign_id = camp.id;
  }
  const accountIds = [...new Set(variants.flatMap((v) => v.account_ids ?? []))];
  if (accountIds.length) {
    const { data: accs } = await supabase.from("social_accounts").select("id,platform").eq("workspace_id", workspace.id).in("id", accountIds);
    const ok = new Map((accs ?? []).map((a) => [a.id as string, a.platform as string]));
    for (const v of variants) for (const a of v.account_ids ?? []) if (ok.get(a) !== v.platform) return { error: "An account does not match its platform." };
  }

  const now = p.intent === "now";
  const scheduled_at = now ? new Date().toISOString() : localToUtc(p.scheduled_local, workspace.timezone);
  if (p.intent === "submit" && scheduled_at && new Date(scheduled_at) < new Date() && !p.needs_approval) {
    return { error: "Pick a time in the future." };
  }
  let status = "draft";
  if (sending) status = p.needs_approval ? "pending_review" : scheduled_at ? "scheduled" : "ready";

  let id = p.id;
  if (id) {
    const { data: cur } = await supabase.from("content_items").select("status").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
    if (!cur) return { error: "Post not found." };
    if (["publishing", "published"].includes(cur.status)) return { error: "This post is already published." };
    const { error } = await supabase.from("content_items").update({
      title, scheduled_at, needs_approval: p.needs_approval, status, campaign_id, review_note: null, updated_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) return { error: error.message };
    await supabase.from("content_variants").delete().eq("content_id", id);
  } else {
    const { data, error } = await supabase.from("content_items").insert({
      workspace_id: workspace.id, title, scheduled_at, needs_approval: p.needs_approval, status, campaign_id, created_by: user.id,
    }).select("id").single();
    if (error || !data) return { error: error?.message ?? "Could not save." };
    id = data.id;
  }
  if (variants.length) {
    const { error } = await supabase.from("content_variants").insert(
      variants.map((v) => ({ content_id: id, workspace_id: workspace.id, platform: v.platform, caption: v.caption, hashtags: v.hashtags, media_ids: v.media_ids, account_ids: v.account_ids ?? [] })),
    );
    if (error) return { error: error.message };
  }
  await clearUnsentJobs(id!);
  if (status === "scheduled" && scheduled_at) await createJobs(workspace.id, id!, scheduled_at);
  if (now && status === "scheduled") await processDue({ contentId: id! }); // post right away
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: p.id ? "content.updated" : "content.created", details: { title, status } });
  revalidatePath(`/${slug}`, "layout");
  redirect(`/${slug}/content`);
}

export async function approveContent(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin", "approver"]);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const { data: c } = await supabase.from("content_items").select("title,status,scheduled_at,created_by").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!c || c.status !== "pending_review") return;
  const status = c.scheduled_at && new Date(c.scheduled_at) > new Date() ? "scheduled" : "ready";
  await supabase.from("content_items").update({ status, review_note: null, updated_at: new Date().toISOString() }).eq("id", id);
  if (status === "scheduled" && c.scheduled_at) await createJobs(workspace.id, id, c.scheduled_at);
  await notifyUser(c.created_by, "Post approved", `"${c.title}" was approved.`);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "content.approved", details: { title: c.title } });
  revalidatePath(`/${slug}/content`);
}

export async function requestChanges(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin", "approver"]);
  const id = String(form.get("id") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  const supabase = await createClient();
  const { data: c } = await supabase.from("content_items").select("title,status,created_by").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!c || c.status !== "pending_review") return;
  await notifyUser(c.created_by, "Changes needed", `"${c.title}": ${note || "Changes needed"}`, "warning");
  await supabase.from("content_items").update({ status: "draft", review_note: note || "Changes needed", updated_at: new Date().toISOString() }).eq("id", id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "content.changes_requested", details: { title: c.title, note } });
  revalidatePath(`/${slug}/content`);
}

export async function deleteContent(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("content_items").delete().eq("id", id).eq("workspace_id", workspace.id).not("status", "in", "(publishing,published)");
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "content.deleted", details: { id } });
  revalidatePath(`/${slug}/content`);
}

export async function publishNow(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const { data: c } = await supabase.from("content_items").select("title,status").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!c || !["ready", "scheduled"].includes(c.status)) return;
  await clearUnsentJobs(id);
  await createJobs(workspace.id, id, new Date().toISOString());
  await supabase.from("content_items").update({ status: "scheduled", updated_at: new Date().toISOString() }).eq("id", id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "content.publish_now", details: { title: c.title } });
  await processDue({ contentId: id });
  revalidatePath(`/${slug}`, "layout");
}
