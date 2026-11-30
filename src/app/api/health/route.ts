import { NextResponse } from "next/server";

// Shows only yes/no for each setting. Never prints any value.
export function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const gem = process.env.GEMINI_API_KEY ?? "";
  const enc = process.env.TOKEN_ENCRYPTION_KEY ?? "";
  const metaSecret = process.env.META_APP_SECRET ?? "";
  return NextResponse.json({
    linkedin_client_id_set: !!process.env.LINKEDIN_CLIENT_ID,
    linkedin_secret_set: !!process.env.LINKEDIN_CLIENT_SECRET,
    linkedin_secret_has_spaces: /\s/.test(process.env.LINKEDIN_CLIENT_SECRET ?? ""),
    smtp_host_set: !!process.env.SMTP_HOST,
    smtp_user_set: !!process.env.SMTP_USER,
    smtp_pass_set: !!process.env.SMTP_PASS,
    smtp_pass_has_spaces: /\s/.test(process.env.SMTP_PASS ?? ""),
    meta_app_id_set: !!process.env.META_APP_ID,
    meta_app_secret_set: !!metaSecret,
    meta_secret_has_spaces_or_quotes: /[\s"']/.test(metaSecret),
    meta_config_id_set: !!process.env.META_CONFIG_ID,
    token_key_set: !!enc,
    token_key_is_valid: Buffer.from(enc, "base64").length >= 32,
    ai_key_set: !!gem,
    ai_key_has_spaces_or_quotes: /[\s"']/.test(gem),
    cron_secret_set: !!process.env.CRON_SECRET,
    url_set: !!url,
    url_looks_valid: /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url),
    public_key_set: !!pub,
    public_key_has_spaces_or_quotes: /[\s"']/.test(pub),
    secret_key_set: !!secret,
    secret_key_has_spaces_or_quotes: /[\s"']/.test(secret),
  });
}
