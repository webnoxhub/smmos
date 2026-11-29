import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function notifyUser(userId: string | null | undefined, title: string, body: string, severity: "info" | "warning" | "critical" = "info") {
  if (!userId) return;
  await createAdminClient().from("notifications").insert({ user_id: userId, title, body, severity });
}
