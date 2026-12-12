import { NextResponse, type NextRequest } from "next/server";
import { requireWorkspace } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptToken } from "@/lib/crypto";
import { li, linkedinConfigured } from "@/lib/linkedin";
import { enablePlatforms } from "@/lib/enable-platform";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const cookie = request.cookies.get("li_oauth")?.value ?? "";
  const [nonce, ...rest] = cookie.split(".");
  const slug = rest.join(".");
  const back = (params: string) => {
    const r = NextResponse.redirect(new URL(slug ? `/${slug}/accounts?${params}` : `/workspaces`, request.url));
    r.cookies.set("li_oauth", "", { maxAge: 0, path: "/api/oauth/linkedin" });
    return r;
  };

  if (!nonce || !slug || q.get("state") !== nonce) return back("li_error=state");
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  if (q.get("error") || !q.get("code")) return back("li_error=denied");
  if (!linkedinConfigured()) return back("li_error=not_configured");

  const tok = await li<{ access_token: string; expires_in?: number; scope?: string }>("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    form: {
      grant_type: "authorization_code", code: q.get("code")!, client_id: process.env.LINKEDIN_CLIENT_ID!,
      client_secret: process.env.LINKEDIN_CLIENT_SECRET!, redirect_uri: `${request.nextUrl.origin}/api/oauth/linkedin/callback`,
    },
  });
  if (!tok.ok) return back("li_error=token");

  const me = await li<{ sub: string; name?: string; given_name?: string; family_name?: string }>("https://api.linkedin.com/v2/userinfo", { token: tok.data.access_token });
  if (!me.ok || !me.data.sub) return back("li_error=profile");
  const name = me.data.name || [me.data.given_name, me.data.family_name].filter(Boolean).join(" ") || "LinkedIn profile";

  const db = createAdminClient();
  const { data: existing } = await db.from("social_accounts").select("id").eq("workspace_id", workspace.id).eq("platform", "linkedin").eq("external_id", me.data.sub).maybeSingle();
  let id = existing?.id as string | undefined;
  const fields = { display_name: name, status: "connected", connected_via: "oauth" };
  const extra = { username: null, account_name: name };
  if (id) {
    const r = await db.from("social_accounts").update({ ...fields, ...extra }).eq("id", id);
    if (r.error) await db.from("social_accounts").update(fields).eq("id", id);
  } else {
    const base = { workspace_id: workspace.id, platform: "linkedin", external_id: me.data.sub, created_by: user.id, ...fields };
    let ins = await db.from("social_accounts").insert({ ...base, ...extra }).select("id").single();
    if (ins.error) ins = await db.from("social_accounts").insert(base).select("id").single();
    id = ins.data?.id;
  }
  if (!id) return back("li_error=save");
  const expires = tok.data.expires_in ? new Date(Date.now() + tok.data.expires_in * 1000).toISOString() : null;
  await db.from("oauth_credentials").upsert({ account_id: id, workspace_id: workspace.id, access_token_enc: encryptToken(tok.data.access_token, workspace.id), expires_at: expires, scopes: ["w_member_social"], updated_at: new Date().toISOString() });
  await enablePlatforms(workspace.id, ["linkedin"]);
  await db.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "account.connected_linkedin", details: { name } });
  return back("li=ok");
}
