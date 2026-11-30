import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "crypto";
import { requireWorkspace } from "@/lib/auth";
import { LI_SCOPES, linkedinConfigured } from "@/lib/linkedin";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  await requireWorkspace(slug, ["owner", "admin"]);
  if (!linkedinConfigured()) return NextResponse.redirect(new URL(`/${slug}/accounts?li_error=not_configured`, request.url));

  const nonce = randomBytes(16).toString("hex");
  const url = new URL("https://www.linkedin.com/oauth/v2/authorization");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", process.env.LINKEDIN_CLIENT_ID!);
  url.searchParams.set("redirect_uri", `${request.nextUrl.origin}/api/oauth/linkedin/callback`);
  url.searchParams.set("state", nonce);
  url.searchParams.set("scope", LI_SCOPES.join(" "));

  const res = NextResponse.redirect(url);
  res.cookies.set("li_oauth", `${nonce}.${slug}`, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/api/oauth/linkedin" });
  return res;
}
