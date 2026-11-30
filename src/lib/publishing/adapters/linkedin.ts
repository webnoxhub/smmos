import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptToken } from "@/lib/crypto";
import { escapeCommentary, li, LI_VERSION, linkedinConfigured } from "@/lib/linkedin";
import type { PlatformAdapter, PublishInput, PublishResult } from "../types";

async function creds(accountId: string) {
  const { data } = await createAdminClient().from("oauth_credentials").select("access_token_enc, workspace_id, expires_at").eq("account_id", accountId).maybeSingle();
  return data ? { token: decryptToken(data.access_token_enc, data.workspace_id), expiresAt: data.expires_at as string | null } : null;
}

const REST = { "LinkedIn-Version": LI_VERSION, "X-Restli-Protocol-Version": "2.0.0" };

function fail(status: number, message: string): PublishResult {
  if (status === 426) return { kind: "needs_action", message: "LinkedIn no longer accepts this API version. Set LINKEDIN_VERSION in Vercel to a newer one." };
  if (status === 401) return { kind: "needs_action", message: "LinkedIn login expired. Reconnect this account." };
  if (status === 403) return { kind: "needs_action", message: "LinkedIn did not allow this. Check that Share on LinkedIn is approved for the app, then reconnect." };
  if (status === 422) return { kind: "needs_action", message: `LinkedIn rejected the post: ${message}` };
  if (status === 0 || status === 429 || status >= 500) return { kind: "temporary", message };
  return { kind: "needs_action", message };
}

async function uploadImage(token: string, owner: string, url: string): Promise<{ id?: string; error?: PublishResult }> {
  const init = await li<{ value: { uploadUrl: string; image: string } }>("https://api.linkedin.com/rest/images?action=initializeUpload", {
    method: "POST", token, headers: REST, json: { initializeUploadRequest: { owner } },
  });
  if (!init.ok) return { error: fail(init.status, init.message) };
  const file = await fetch(url, { signal: AbortSignal.timeout(45_000) }).catch(() => null);
  if (!file?.ok) return { error: { kind: "temporary", message: "Could not read the image from storage." } };
  const put = await li(init.data.value.uploadUrl, { method: "PUT", token, body: Buffer.from(await file.arrayBuffer()) });
  if (!put.ok) return { error: fail(put.status, put.message) };
  return { id: init.data.value.image };
}

export const linkedinAdapter: PlatformAdapter = {
  platform: "linkedin",
  canAutoPublish: (a) => !!a && a.connected_via === "oauth" && !!a.external_id && linkedinConfigured(),
  async publish(i: PublishInput) {
    if (i.media.some((m) => m.mime.startsWith("video/"))) return { kind: "manual", message: "Video posts to LinkedIn are not supported yet. Post it manually." };
    if (i.media.length > 9) return { kind: "manual", message: "More than 9 images in one LinkedIn post is not supported. Post it manually." };
    const c = await creds(i.account!.id);
    if (!c) return { kind: "needs_action", message: "Login token missing. Reconnect this account." };
    if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { kind: "needs_action", message: "LinkedIn login expired (it lasts 60 days). Reconnect this account." };

    const author = `urn:li:person:${i.account!.external_id}`;
    const text = [i.caption, i.hashtags].filter(Boolean).join("\n\n");
    const body: Record<string, unknown> = {
      author, commentary: escapeCommentary(text).slice(0, 3000), visibility: "PUBLIC",
      distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
      lifecycleState: "PUBLISHED", isReshareDisabledByAuthor: false,
    };
    const ids: string[] = [];
    for (const m of i.media) {
      const up = await uploadImage(c.token, author, m.url);
      if (up.error) return up.error;
      ids.push(up.id!);
    }
    if (ids.length === 1) body.content = { media: { id: ids[0] } };
    if (ids.length > 1) body.content = { multiImage: { images: ids.map((id) => ({ id })) } };

    const post = await li("https://api.linkedin.com/rest/posts", { method: "POST", token: c.token, headers: REST, json: body });
    if (!post.ok) return fail(post.status, post.message);
    return { kind: "published", externalId: post.headers.get("x-restli-id") ?? "linkedin-post" };
  },
};
