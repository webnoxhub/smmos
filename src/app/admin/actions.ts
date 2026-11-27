"use server";
import { revalidatePath } from "next/cache";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/lockout";

export async function unlockAccount(form: FormData) {
  const master = await requireMaster();
  const email = String(form.get("email") ?? "").toLowerCase();
  if (!email) return;
  await createAdminClient().from("login_security").delete().eq("email", email);
  await audit("auth.unlocked_by_master", email, { by: master.email }, master.id);
  revalidatePath("/admin");
}

export async function markAlertsRead() {
  const master = await requireMaster();
  await createAdminClient().from("notifications").update({ read_at: new Date().toISOString() })
    .eq("user_id", master.id).is("read_at", null);
  revalidatePath("/admin");
}
