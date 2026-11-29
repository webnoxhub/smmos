import { NextResponse } from "next/server";

// Shows only yes/no for each setting. Never prints any value.
export function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const gem = process.env.GEMINI_API_KEY ?? "";
  return NextResponse.json({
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
