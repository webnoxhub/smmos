import { NextResponse, type NextRequest } from "next/server";
import { processDue, releaseStuck } from "@/lib/publishing/worker";

export const maxDuration = 60;

// Called every minute by Supabase pg_cron (or any scheduler). Needs: Authorization: Bearer <CRON_SECRET>
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  await releaseStuck();
  const processed = await processDue({ limit: 20 });
  return NextResponse.json({ processed });
}
