import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptToken } from "@/lib/crypto";
import { classify, graph, metaConfigured } from "@/lib/meta";
import type { PlatformAdapter, PublishInput, PublishResult } from "../types";

async function tokenFor(accountId: string): Promise<string | null> {
  const db = createAdminClient();
  const { data } = await db.from("oauth_credentials").select("access_token_enc, workspace_id").eq("account_id", accountId).maybeSingle();
  return data ? decryptToken(data.access_token_enc, data.workspace_id) : null;
}

const fail = (status: number, e: { code?: number; message?: string }): PublishResult => ({ kind: classify(status, e), message: e.message ?? "Meta rejected the request" });
const text = (i: PublishInput) => [i.caption, i.hashtags].filter(Boolean).join("\n\n");
const canAuto = (a: PublishInput["account"]) => !!a && a.connected_via === "oauth" && !!a.external_id && metaConfigured();

export const facebookAdapter: PlatformAdapter = {
  platform: "facebook",
  canAutoPublish: canAuto,
  async publish(i) {
    if (i.media.length > 1) return { kind: "manual", message: "Several images in one Facebook post are not supported yet. Post it manually." };
    const token = await tokenFor(i.account!.id);
    if (!token) return { kind: "needs_action", message: "Login token missing. Reconnect this account." };
    const page = i.account!.external_id!;
    const m = i.media[0];
    const r = !m
      ? await graph<{ id: string }>(`${page}/feed`, { method: "POST", token, params: { message: text(i) } })
      : m.mime.startsWith("video/")
        ? await graph<{ id: string }>(`${page}/videos`, { method: "POST", token, params: { file_url: m.url, description: text(i) } })
        : await graph<{ id: string; post_id?: string }>(`${page}/photos`, { method: "POST", token, params: { url: m.url, caption: text(i), published: "true" } });
    if (!r.ok) return fail(r.status, r.error);
    return { kind: "published", externalId: (r.data as { post_id?: string }).post_id ?? r.data.id };
  },
};

export const instagramAdapter: PlatformAdapter = {
  platform: "instagram",
  canAutoPublish: canAuto,
  async publish(i) {
    if (!i.media.length) return { kind: "manual", message: "Instagram needs an image or video." };
    if (i.media.length > 1) return { kind: "manual", message: "Carousel posts are not supported yet. Post it manually." };
    const token = await tokenFor(i.account!.id);
    if (!token) return { kind: "needs_action", message: "Login token missing. Reconnect this account." };
    const ig = i.account!.external_id!;
    const m = i.media[0];
    const video = m.mime.startsWith("video/");
    const created = await graph<{ id: string }>(`${ig}/media`, {
      method: "POST", token,
      params: video ? { media_type: "REELS", video_url: m.url, caption: text(i) } : { image_url: m.url, caption: text(i) },
    });
    if (!created.ok) return fail(created.status, created.error);
    if (video) {
      // Instagram processes video first. Wait up to about 40 seconds, otherwise try again later.
      let ready = false;
      for (let n = 0; n < 13 && !ready; n++) {
        await new Promise((r) => setTimeout(r, 3000));
        const s = await graph<{ status_code: string }>(created.data.id, { token, params: { fields: "status_code" } });
        if (s.ok && s.data.status_code === "FINISHED") ready = true;
        if (s.ok && s.data.status_code === "ERROR") return { kind: "needs_action", message: "Instagram could not process this video." };
      }
      if (!ready) return { kind: "temporary", message: "Instagram is still processing the video." };
    }
    const pub = await graph<{ id: string }>(`${ig}/media_publish`, { method: "POST", token, params: { creation_id: created.data.id } });
    if (!pub.ok) return fail(pub.status, pub.error);
    return { kind: "published", externalId: pub.data.id };
  },
};
