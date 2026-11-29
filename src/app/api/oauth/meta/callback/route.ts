import { NextResponse, type NextRequest } from "next/server";
import { requireWorkspace } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptToken } from "@/lib/crypto";
import { graph, metaConfigured } from "@/lib/meta";

type Page = { id: string; name: string; access_token: string; instagram_business_account?: { id: string; username?: string } };

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const cookie = request.cookies.get("meta_oauth")?.value ?? "";
  const [nonce, ...rest] = cookie.split(".");
  const slug = rest.join(".");
  const back = (params: string) => {
    const r = NextResponse.redirect(new URL(slug ? `/w/${slug}/accounts?${params}` : `/workspaces`, request.url));
    r.cookies.set("meta_oauth", "", { maxAge: 0, path: "/api/oauth/meta" });
    return r;
  };

  if (!nonce || !slug || q.get("state") !== nonce) return back("meta_error=state");
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  if (q.get("error") || !q.get("code")) return back("meta_error=denied");
  if (!metaConfigured()) return back("meta_error=not_configured");

  const redirectUri = `${request.nextUrl.origin}/api/oauth/meta/callback`;
  const appId = process.env.META_APP_ID!;
  const secret = process.env.META_APP_SECRET!;

  const short = await graph<{ access_token: string }>("oauth/access_token", { params: { client_id: appId, client_secret: secret, redirect_uri: redirectUri, code: q.get("code")! } });
  if (!short.ok) return back("meta_error=token");
  const long = await graph<{ access_token: string }>("oauth/access_token", { params: { grant_type: "fb_exchange_token", client_id: appId, client_secret: secret, fb_exchange_token: short.data.access_token } });
  const userToken = long.ok ? long.data.access_token : short.data.access_token;

  const pages = await graph<{ data: Page[] }>("me/accounts", { token: userToken, params: { fields: "id,name,access_token,instagram_business_account{id,username}", limit: "100" } });
  if (!pages.ok) return back("meta_error=pages");
  if (!pages.data.data.length) return back("meta_error=no_pages");

  const db = createAdminClient();
  const scopes = ["pages_manage_posts", "instagram_content_publish"];
  async function save(platform: "facebook" | "instagram", externalId: string, name: string, token: string) {
    const { data: existing } = await db.from("social_accounts").select("id").eq("workspace_id", workspace.id).eq("platform", platform).eq("external_id", externalId).maybeSingle();
    let id = existing?.id as string | undefined;
    if (id) await db.from("social_accounts").update({ display_name: name, status: "connected", connected_via: "oauth" }).eq("id", id);
    else {
      const { data: ins } = await db.from("social_accounts").insert({ workspace_id: workspace.id, platform, display_name: name, external_id: externalId, status: "connected", connected_via: "oauth", created_by: user.id }).select("id").single();
      id = ins?.id;
    }
    if (!id) return false;
    await db.from("oauth_credentials").upsert({ account_id: id, workspace_id: workspace.id, access_token_enc: encryptToken(token, workspace.id), scopes, updated_at: new Date().toISOString() });
    return true;
  }

  let count = 0;
  for (const p of pages.data.data) {
    if (workspace.enabled_platforms.includes("facebook") && (await save("facebook", p.id, p.name, p.access_token))) count++;
    const ig = p.instagram_business_account;
    if (ig && workspace.enabled_platforms.includes("instagram") && (await save("instagram", ig.id, ig.username ? `@${ig.username}` : p.name, p.access_token))) count++;
  }
  await db.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "account.connected_meta", details: { count } });
  return back(count ? `meta=ok&count=${count}` : "meta_error=platform_off");
}
