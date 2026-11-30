"use server";
import { revalidatePath } from "next/cache";
import { getProfile, requireWorkspace, type Role } from "@/lib/auth";
import { createInvite } from "@/lib/invites";
import { createClient } from "@/lib/supabase/server";

const INVITE_ROLES = ["admin", "editor", "approver", "viewer"];

async function guard(slug: string) {
  return requireWorkspace(slug, ["owner", "admin"]);
}

async function log(workspaceId: string, userId: string, action: string, details: object) {
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({ workspace_id: workspaceId, user_id: userId, action, details });
}

export type InviteState = { error?: string; path?: string; emailed?: boolean; note?: string; email?: string };

export async function inviteMember(slug: string, _: InviteState, form: FormData): Promise<InviteState> {
  const { workspace, user, role, masterView } = await guard(slug);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const r = String(form.get("role") ?? "");
  const isMaster = masterView || (await getProfile()).is_master;
  const allowed = isMaster ? ["owner", ...INVITE_ROLES] : INVITE_ROLES;
  if (!email.includes("@") || !allowed.includes(r)) return { error: "Enter a valid email and role." };
  if (r === "admin" && role !== "owner") return { error: "Only the owner can invite admins." };
  const supabase = await createClient();
  const inv = await createInvite(supabase, { workspaceId: workspace.id, workspaceName: workspace.name, email, role: r, invitedBy: user.id });
  if (inv.error) return { error: inv.error };
  await log(workspace.id, user.id, "team.invited", { email, role: r });
  revalidatePath(`/${slug}/team`);
  return { path: inv.path, emailed: inv.emailed, note: inv.note, email };
}

export async function revokeInvite(slug: string, form: FormData) {
  const { workspace, user } = await guard(slug);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("workspace_invites").delete().eq("id", id).eq("workspace_id", workspace.id);
  await log(workspace.id, user.id, "team.invite_revoked", { id });
  revalidatePath(`/${slug}/team`);
}

async function targetRole(workspaceId: string, userId: string): Promise<Role | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("workspace_members").select("role").eq("workspace_id", workspaceId).eq("user_id", userId).maybeSingle();
  return (data?.role as Role) ?? null;
}

export async function changeRole(slug: string, form: FormData) {
  const { workspace, user, role } = await guard(slug);
  const target = String(form.get("user_id") ?? "");
  const r = String(form.get("role") ?? "");
  if (!INVITE_ROLES.includes(r) || target === user.id) return;
  const current = await targetRole(workspace.id, target);
  if (!current || current === "owner") return;
  if ((current === "admin" || r === "admin") && role !== "owner") return;
  const supabase = await createClient();
  await supabase.from("workspace_members").update({ role: r }).eq("workspace_id", workspace.id).eq("user_id", target);
  await log(workspace.id, user.id, "team.role_changed", { target, role: r });
  revalidatePath(`/${slug}/team`);
}

export async function removeMember(slug: string, form: FormData) {
  const { workspace, user, role } = await guard(slug);
  const target = String(form.get("user_id") ?? "");
  if (target === user.id) return;
  const current = await targetRole(workspace.id, target);
  if (!current || current === "owner") return;
  if (current === "admin" && role !== "owner") return;
  const supabase = await createClient();
  await supabase.from("workspace_members").delete().eq("workspace_id", workspace.id).eq("user_id", target);
  await log(workspace.id, user.id, "team.member_removed", { target });
  revalidatePath(`/${slug}/team`);
}
