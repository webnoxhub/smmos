"use server";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { askJson } from "@/lib/ai";
import { PLATFORMS, platformName } from "@/lib/platforms";
import { gmtLabel } from "@/lib/utils";

const LIMIT_PER_HOUR = 30;
const STR = { type: "string" } as const;
const arr = (items: object) => ({ type: "array", items });

/** Members who can write content use the AI. A per-user hourly limit keeps the bill safe. */
async function start(slug: string) {
  const ctx = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const supabase = await createClient();
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await supabase.from("audit_logs").select("id", { count: "exact", head: true })
    .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.user.id).eq("action", "ai.used").gte("created_at", since);
  if ((count ?? 0) >= LIMIT_PER_HOUR) return { ...ctx, supabase, blocked: `You used the AI ${LIMIT_PER_HOUR} times in the last hour. Try again later.` };
  await supabase.from("audit_logs").insert({ workspace_id: ctx.workspace.id, user_id: ctx.user.id, action: "ai.used", details: {} });
  return { ...ctx, supabase, blocked: null as string | null };
}

const SYSTEM = `You are a social media writer and strategist for small businesses. Be specific, natural and honest.
Never invent statistics, results or facts about the business. Never promise reach or growth. Hashtags help discovery but do not guarantee reach.
Follow each platform's norms and character limits. Write in the language of the brief.`;

export type CaptionResult = { options: { caption: string; hashtags: string[] }[]; keywords: string[] };

export async function generateCaptions(slug: string, form: FormData): Promise<{ error?: string; result?: CaptionResult }> {
  const { workspace, blocked } = await start(slug);
  if (blocked) return { error: blocked };
  const brief = String(form.get("brief") ?? "").trim().slice(0, 1500);
  const platform = String(form.get("platform") ?? "");
  const tone = String(form.get("tone") ?? "friendly").slice(0, 40);
  const p = PLATFORMS.find((x) => x.id === platform);
  if (brief.length < 5) return { error: "Describe the post in a sentence or two." };
  if (!p || !workspace.enabled_platforms.includes(platform)) return { error: "Choose a platform that is enabled for this workspace." };
  const { data, error } = await askJson<CaptionResult>(
    SYSTEM,
    `Business: ${workspace.name}\nPlatform: ${p.name} (caption limit ${p.max} characters)\nTone: ${tone}\nBrief: ${brief}\n\nWrite 3 different caption options for ${p.name}, each within the limit, with 5 to 10 relevant hashtags each (no # symbol inside the array items needed, plain words). Also list 5 SEO keywords or search phrases for this post. For YouTube write a title first line then the description. For Pinterest write a keyword rich description. For LinkedIn keep it professional.`,
    { type: "object", additionalProperties: false, required: ["options", "keywords"], properties: {
      options: arr({ type: "object", additionalProperties: false, required: ["caption", "hashtags"], properties: { caption: STR, hashtags: arr(STR) } }),
      keywords: arr(STR) } },
  );
  if (error || !data) return { error };
  if (!Array.isArray(data.options) || !data.options.length) return { error: "The AI answer was not usable. Try again." };
  data.keywords = Array.isArray(data.keywords) ? data.keywords : [];
  data.options = data.options.map((o) => ({ hashtags: Array.isArray(o.hashtags) ? o.hashtags : [], caption: String(o.caption ?? "").slice(0, p.max) }));
  return { result: data };
}

export type BestTimeResult = { slots: { day: string; time: string; reason: string }[]; note: string };

export async function suggestBestTime(slug: string, form: FormData): Promise<{ error?: string; result?: BestTimeResult }> {
  const { workspace, supabase, blocked } = await start(slug);
  if (blocked) return { error: blocked };
  const platform = String(form.get("platform") ?? "");
  if (!workspace.enabled_platforms.includes(platform)) return { error: "Choose a platform that is enabled for this workspace." };
  const audience = String(form.get("audience") ?? "").trim().slice(0, 300);
  // Real engagement data is not collected yet. Count published posts so the AI can be honest about it.
  const { count } = await supabase.from("publish_jobs").select("id", { count: "exact", head: true })
    .eq("workspace_id", workspace.id).eq("platform", platform).eq("status", "published");
  const { data, error } = await askJson<BestTimeResult>(
    SYSTEM,
    `Platform: ${platformName(platform)}\nWorkspace timezone: ${workspace.timezone} (${gmtLabel(workspace.timezone)})\nAudience: ${audience || "not described"}\nPublished posts so far on this platform: ${count ?? 0}\nReal engagement data available: NO\n\nSuggest up to 4 posting slots in the workspace timezone based on general good practice for this platform and audience. This is NOT based on this account's own results, so say so clearly in "note" and call it experimental. Do not state numbers or percentages. Use 24 hour times like 19:30.`,
    { type: "object", additionalProperties: false, required: ["slots", "note"], properties: {
      slots: arr({ type: "object", additionalProperties: false, required: ["day", "time", "reason"], properties: { day: STR, time: STR, reason: STR } }),
      note: STR } },
    1500,
  );
  if (error || !data) return { error };
  if (!Array.isArray(data.slots)) return { error: "The AI answer was not usable. Try again." };
  return { result: data };
}

export type AuditIssue = { severity: "high" | "medium" | "low"; platform: string; message: string; fix: string };
export type AuditResult = { issues: AuditIssue[]; summary: string };

export async function auditPost(slug: string, form: FormData): Promise<{ error?: string; result?: AuditResult }> {
  const { workspace, supabase, blocked } = await start(slug);
  if (blocked) return { error: blocked };
  const id = String(form.get("content_id") ?? "");
  const { data: c } = await supabase.from("content_items").select("title,status,scheduled_at").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!c) return { error: "Choose a post to check." };
  const { data: vs } = await supabase.from("content_variants").select("platform,caption,hashtags,media_ids,account_ids").eq("content_id", id);
  if (!vs?.length) return { error: "This post has no platform versions yet." };

  // Checks that need no AI: they are certain.
  const issues: AuditIssue[] = [];
  const needsMedia = ["instagram", "tiktok", "youtube", "pinterest"];
  const accountIds = [...new Set(vs.flatMap((v) => v.account_ids ?? []))];
  const { data: accs } = accountIds.length ? await supabase.from("social_accounts").select("id,status,display_name").in("id", accountIds) : { data: [] };
  for (const v of vs) {
    const meta = PLATFORMS.find((x) => x.id === v.platform);
    const name = platformName(v.platform);
    if (meta && v.caption.length > meta.max) issues.push({ severity: "high", platform: name, message: `Caption is ${v.caption.length} characters, the limit is ${meta.max}.`, fix: "Shorten the caption." });
    if (!v.caption.trim()) issues.push({ severity: "high", platform: name, message: "Caption is empty.", fix: "Write a caption." });
    if (needsMedia.includes(v.platform) && !(v.media_ids ?? []).length) issues.push({ severity: "high", platform: name, message: `${name} needs an image or video.`, fix: "Attach media from the library." });
    if (!(v.account_ids ?? []).length) issues.push({ severity: "medium", platform: name, message: "No account selected, so this will need manual publishing.", fix: "Pick an account in the composer." });
    for (const a of accs ?? []) if ((v.account_ids ?? []).includes(a.id) && a.status !== "connected") issues.push({ severity: "medium", platform: name, message: `Account "${a.display_name}" is not connected for auto publishing.`, fix: "Connect it, or publish manually." });
  }
  if (c.scheduled_at && new Date(c.scheduled_at) < new Date() && !["published", "publishing"].includes(c.status)) issues.push({ severity: "high", platform: "All", message: "The scheduled time is in the past.", fix: "Pick a new time." });

  const { data: ai, error } = await askJson<AuditResult>(
    SYSTEM,
    `Review this post for quality. Do not repeat these technical issues that were already found: ${issues.map((i) => i.message).join(" | ") || "none"}.\n\nTitle: ${c.title}\n${vs.map((v) => `--- ${platformName(v.platform)}\nCaption: ${v.caption}\nHashtags: ${v.hashtags}`).join("\n")}\n\nList only real problems or clear improvements: unclear message, weak call to action, tone not fit for the platform, too many or irrelevant hashtags, spelling mistakes. Each item needs a short fix. If the post is good, return an empty issues list. "summary" is one sentence. Suggestions only, you do not change anything.`,
    { type: "object", additionalProperties: false, required: ["issues", "summary"], properties: {
      issues: arr({ type: "object", additionalProperties: false, required: ["severity", "platform", "message", "fix"], properties: { severity: { type: "string", enum: ["high", "medium", "low"] }, platform: STR, message: STR, fix: STR } }),
      summary: STR } },
    2500,
  );
  if (error || !ai) return issues.length ? { result: { issues, summary: "Technical checks only. The AI review was not available." } } : { error };
  const extra = (Array.isArray(ai.issues) ? ai.issues : []).filter((i) => i && ["high", "medium", "low"].includes(i.severity));
  return { result: { issues: [...issues, ...extra], summary: String(ai.summary ?? "") } };
}
