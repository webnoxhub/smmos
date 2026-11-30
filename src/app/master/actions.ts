"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cleanSlug, slugError } from "@/lib/slug";
import { PLATFORMS } from "@/lib/platforms";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/lockout";

export async function unlockAccount(form: FormData) {
  const master = await requireMaster();
  const email = String(form.get("email") ?? "").toLowerCase();
  if (!email) return;
  await createAdminClient().from("login_security").delete().eq("email", email);
  await audit("auth.unlocked_by_master", email, { by: master.email }, master.id);
  revalidatePath("/master/security");
}

export async function markAlertsRead() {
  const master = await requireMaster();
  await createAdminClient().from("notifications").update({ read_at: new Date().toISOString() })
    .eq("user_id", master.id).is("read_at", null);
  revalidatePath("/master/security");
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
  revalidatePath("/master/workspaces");
}

export async function leaveWorkspace(form: FormData) {
  const { master, db } = await guardMaster();
  const id = String(form.get("workspace_id") ?? "");
  const { data: owners } = await db.from("workspace_members").select("user_id").eq("workspace_id", id).eq("role", "owner");
  if ((owners?.length ?? 0) < 2) return { error: "A workspace needs at least one other owner before you can leave." };
  await db.from("workspace_members").delete().eq("workspace_id", id).eq("user_id", master.id);
  await db.from("audit_logs").insert({ workspace_id: id, user_id: master.id, email: master.email, action: "master.left_workspace", details: {} });
  revalidatePath("/master/workspaces");
}

export async function lockAccount(form: FormData) {
  const { master, db } = await guardMaster();
  const email = String(form.get("email") ?? "").toLowerCase();
  if (!email || email === master.email.toLowerCase()) return { error: "You cannot lock your own account." };
  await db.from("login_security").upsert({ email, state: "locked", freeze_tries: 5, next_try_at: null, updated_at: new Date().toISOString() });
  await audit("auth.locked_by_master", email, { by: master.email }, master.id);
  revalidatePath("/master/users");
}

export async function setRequestStatus(form: FormData) {
  const { db } = await guardMaster();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!["new", "contacted", "closed"].includes(status)) return { error: "Bad status." };
  await db.from("join_requests").update({ status }).eq("id", id);
  revalidatePath("/master/requests");
}

export async function updateWorkspaceAdmin(form: FormData) {
  const { master, db } = await guardMaster();
  const id = String(form.get("workspace_id") ?? "");
  const { data: cur } = await db.from("workspaces").select("slug,name").eq("id", id).maybeSingle();
  if (!cur) return { error: "Workspace not found." };
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  if (name.length < 2) return { error: "Enter a workspace name." };
  const slug = cleanSlug(String(form.get("slug") ?? ""));
  if (slug !== cur.slug) {
    const bad = slugError(slug);
    if (bad) return { error: bad };
  }
  const valid = PLATFORMS.map((p) => p.id as string);
  const platforms = form.getAll("platforms").map(String).filter((p) => valid.includes(p));
  const { error } = await db.from("workspaces").update({ name, slug, enabled_platforms: platforms }).eq("id", id);
  if (error) return { error: /duplicate|unique/i.test(error.message) ? "That address is already taken. Choose another." : error.message };
  await db.from("audit_logs").insert({ workspace_id: id, user_id: master.id, email: master.email, action: "master.workspace_edited", details: { name, slug, platforms } });
  revalidatePath("/master/workspaces");
  revalidatePath(`/${cur.slug}`, "layout");
}

export async function deleteWorkspaceAdmin(form: FormData) {
  const { master, db } = await guardMaster();
  const id = String(form.get("workspace_id") ?? "");
  const typed = String(form.get("confirm") ?? "").trim();
  const { data: cur } = await db.from("workspaces").select("slug,name").eq("id", id).maybeSingle();
  if (!cur) return { error: "Workspace not found." };
  if (typed !== cur.slug) return { error: `Type the address "${cur.slug}" to confirm.` };
  const { error } = await db.from("workspaces").delete().eq("id", id);
  if (error) return { error: error.message };
  await db.from("audit_logs").insert({ user_id: master.id, email: master.email, action: "master.workspace_deleted", details: { name: cur.name, slug: cur.slug } });
  revalidatePath("/master/workspaces");
  redirect("/master/workspaces");
}
