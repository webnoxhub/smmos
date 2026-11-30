import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AppUser = { id: string; email: string | undefined; user_metadata: Record<string, unknown> };

// getClaims checks the login token signature on the server without an extra network call.
export const getUser = cache(async (): Promise<AppUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (!c?.sub) return null;
  return { id: c.sub, email: c.email as string | undefined, user_metadata: (c.user_metadata as Record<string, unknown>) ?? {} };
});

export const requireUser = async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
};

export const getProfile = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (data) return data as { id: string; email: string; full_name: string | null; is_master: boolean };
  // Profile row is missing (for example the signup trigger did not run). Create it once on the server.
  const email = (user.email ?? "").toLowerCase();
  const admin = createAdminClient();
  await admin.from("profiles").upsert({ id: user.id, email, full_name: String(user.user_metadata?.full_name ?? "") }, { onConflict: "id" });
  const { data: again } = await admin.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (again ?? { id: user.id, email, full_name: null, is_master: false }) as { id: string; email: string; full_name: string | null; is_master: boolean };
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
  type Ws = { id: string; name: string; slug: string; timezone: string; enabled_platforms: string[] };
  // One query: only my membership row, joined to the workspace with this slug.
  const { data: m } = await supabase
    .from("workspace_members")
    .select("role, workspaces!inner(id,name,slug,timezone,enabled_platforms)")
    .eq("user_id", user.id)
    .eq("workspaces.slug", slug)
    .maybeSingle();
  if (!m) {
    // The master can look at any workspace, read only. Pages that need a role, and all actions, stay closed.
    const profile = await getProfile();
    if (!profile.is_master || roles) notFound();
    const { data: ws } = await supabase.from("workspaces").select("id,name,slug,timezone,enabled_platforms").eq("slug", slug).maybeSingle();
    if (!ws) notFound();
    return { user, workspace: ws as Ws, role: "viewer" as Role, masterView: true };
  }
  if (roles && !roles.includes(m.role as Role)) notFound();
  return { user, workspace: m.workspaces as unknown as Ws, role: m.role as Role, masterView: false };
});
