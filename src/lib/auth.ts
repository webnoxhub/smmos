import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

export const requireUser = async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
};

export const getProfile = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return data as { id: string; email: string; full_name: string | null; is_master: boolean };
});

export const requireMaster = async () => {
  const p = await getProfile();
  if (!p.is_master) notFound();
  return p;
};

export type Role = "owner" | "admin" | "editor" | "approver" | "viewer";

/** Server side check: logged in, member of this workspace, role allowed. RLS repeats it in the DB. */
export const requireWorkspace = cache(async (slug: string, roles?: Role[]) => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: ws } = await supabase.from("workspaces").select("*").eq("slug", slug).maybeSingle();
  if (!ws) notFound();
  const { data: m } = await supabase
    .from("workspace_members").select("role")
    .eq("workspace_id", ws.id).eq("user_id", user.id).maybeSingle();
  if (!m) notFound();
  if (roles && !roles.includes(m.role as Role)) notFound();
  return { user, workspace: ws as { id: string; name: string; slug: string; timezone: string; enabled_platforms: string[] }, role: m.role as Role };
});
