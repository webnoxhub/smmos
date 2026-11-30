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

async function guardMaster() {
  const master = await requireMaster();
  return { master, db: createAdminClient() };
}

export async function joinWorkspace(form: FormData) {
  const { master, db } = await guardMaster();
  const id = String(form.get("workspace_id") ?? "");
  const { data: ws } = await db.from("workspaces").select("id,name").eq("id", id).maybeSingle();
  if (!ws) return { error: "Workspace not found." };
  await db.from("workspace_members").upsert({ workspace_id: id, user_id: master.id, role: "owner" }, { onConflict: "workspace_id,user_id", ignoreDuplicates: true });
  await db.from("audit_logs").insert({ workspace_id: id, user_id: master.id, email: master.email, action: "master.joined_workspace", details: { name: ws.name } });
  revalidatePath("/admin/workspaces");
}

export async function leaveWorkspace(form: FormData) {
  const { master, db } = await guardMaster();
  const id = String(form.get("workspace_id") ?? "");
  const { data: owners } = await db.from("workspace_members").select("user_id").eq("workspace_id", id).eq("role", "owner");
  if ((owners?.length ?? 0) < 2) return { error: "A workspace needs at least one other owner before you can leave." };
  await db.from("workspace_members").delete().eq("workspace_id", id).eq("user_id", master.id);
  await db.from("audit_logs").insert({ workspace_id: id, user_id: master.id, email: master.email, action: "master.left_workspace", details: {} });
  revalidatePath("/admin/workspaces");
}

export async function lockAccount(form: FormData) {
  const { master, db } = await guardMaster();
  const email = String(form.get("email") ?? "").toLowerCase();
  if (!email || email === master.email.toLowerCase()) return { error: "You cannot lock your own account." };
  await db.from("login_security").upsert({ email, state: "locked", freeze_tries: 5, next_try_at: null, updated_at: new Date().toISOString() });
  await audit("auth.locked_by_master", email, { by: master.email }, master.id);
  revalidatePath("/admin/users");
}

export async function setRequestStatus(form: FormData) {
  const { db } = await guardMaster();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!["new", "contacted", "closed"].includes(status)) return { error: "Bad status." };
  await db.from("join_requests").update({ status }).eq("id", id);
  revalidatePath("/admin/requests");
}
