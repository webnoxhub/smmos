import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "crypto";
import { requireWorkspace } from "@/lib/auth";
import { META_SCOPES, metaConfigured } from "@/lib/meta";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  await requireWorkspace(slug, ["owner", "admin"]);
  if (!metaConfigured()) return NextResponse.redirect(new URL(`/w/${slug}/accounts?meta_error=not_configured`, request.url));

  const nonce = randomBytes(16).toString("hex");
  const redirectUri = `${request.nextUrl.origin}/api/oauth/meta/callback`;
  const url = new URL(`https://www.facebook.com/${process.env.META_GRAPH_VERSION || "v23.0"}/dialog/oauth`);
  url.searchParams.set("client_id", process.env.META_APP_ID!);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", nonce);
  url.searchParams.set("response_type", "code");
  // Facebook Login for Business apps use a configuration id. Other apps use scopes.
  if (process.env.META_CONFIG_ID) {
    url.searchParams.set("config_id", process.env.META_CONFIG_ID);
    url.searchParams.set("override_default_response_type", "true"); // asks for a code, which the server swaps for a token
  }
  else url.searchParams.set("scope", META_SCOPES.join(","));

  const res = NextResponse.redirect(url);
  res.cookies.set("meta_oauth", `${nonce}.${slug}`, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/api/oauth/meta" });
  return res;
}
