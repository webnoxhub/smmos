"use server";
import { revalidatePath } from "next/cache";
import { createHash, randomBytes } from "crypto";
import { requireWorkspace, type Role } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const INVITE_ROLES = ["admin", "editor", "approver", "viewer"];

async function guard(slug: string) {
  return requireWorkspace(slug, ["owner", "admin"]);
}

async function log(workspaceId: string, userId: string, action: string, details: object) {
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({ workspace_id: workspaceId, user_id: userId, action, details });
}

export type InviteState = { error?: string; path?: string };

export async function inviteMember(slug: string, _: InviteState, form: FormData): Promise<InviteState> {
  const { workspace, user, role } = await guard(slug);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const r = String(form.get("role") ?? "");
  if (!email.includes("@") || !INVITE_ROLES.includes(r)) return { error: "Enter a valid email and role." };
  if (r === "admin" && role !== "owner") return { error: "Only the owner can invite admins." };
  const token = randomBytes(24).toString("hex");
  const token_hash = createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { error } = await supabase.from("workspace_invites").insert({ workspace_id: workspace.id, email, role: r, token_hash, invited_by: user.id });
  if (error) return { error: error.message };
  await log(workspace.id, user.id, "team.invited", { email, role: r });
  revalidatePath(`/w/${slug}/team`);
  return { path: `/invite/${token}` };
}

export async function revokeInvite(slug: string, form: FormData) {
  const { workspace, user } = await guard(slug);
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("workspace_invites").delete().eq("id", id).eq("workspace_id", workspace.id);
  await log(workspace.id, user.id, "team.invite_revoked", { id });
  revalidatePath(`/w/${slug}/team`);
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
  revalidatePath(`/w/${slug}/team`);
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
  revalidatePath(`/w/${slug}/team`);
}
