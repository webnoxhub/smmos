import { getProfile, requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { InviteForm } from "@/components/invite-form";
import { changeRole, removeMember, revokeInvite } from "./actions";

const ROLES = ["admin", "editor", "approver", "viewer"];
const select = "h-9 rounded-xl border border-border bg-card px-2 text-sm";

export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role, user } = await requireWorkspace(slug);
  const isMaster = (await getProfile()).is_master;
  const canManage = role === "owner" || role === "admin";
  const supabase = await createClient();
  const [{ data: memberRows }, { data: invites }] = await Promise.all([
    supabase.from("workspace_members").select("user_id, role").eq("workspace_id", workspace.id).order("created_at"),
    canManage
      ? supabase.from("workspace_invites").select("id,email,role,expires_at").eq("workspace_id", workspace.id).is("accepted_at", null).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; email: string; role: string; expires_at: string }[] }),
  ]);

  const ids = (memberRows ?? []).map((m) => m.user_id);
  const { data: profileRows } = ids.length ? await supabase.from("profiles").select("id,email,full_name").in("id", ids) : { data: [] };
  const profileOf = new Map((profileRows ?? []).map((p) => [p.id as string, p]));
  const members = (memberRows ?? []).map((m) => ({ ...m, profiles: profileOf.get(m.user_id) ?? null }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Team</h1>
        <p className="text-sm text-muted">People who can work in {workspace.name}.</p>
      </div>

      {canManage && (
        <Card>
          <h2 className="mb-3 font-medium">Invite someone</h2>
          <InviteForm slug={slug} roles={[...(isMaster ? ["owner"] : []), ...ROLES.filter((r) => r !== "admin" || role === "owner")]} />
          <p className="mt-2 text-xs text-muted">After you create an invite, copy the link and send it. It works for 7 days, only for that email, and is shown once.</p>
        </Card>
      )}

      <Card className="divide-y divide-border p-0">
        {(members ?? []).map((m) => {
          const p = m.profiles as unknown as { email: string; full_name: string | null } | null;
          const editable = canManage && m.role !== "owner" && m.user_id !== user.id && (m.role !== "admin" || role === "owner");
          return (
            <div key={m.user_id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{p?.full_name || p?.email}</div>
                <div className="truncate text-xs text-muted">{p?.email}</div>
              </div>
              {editable ? (
                <>
                  <ActionForm action={changeRole.bind(null, slug)} success="Role updated" className="flex items-center gap-2">
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <select name="role" defaultValue={m.role} className={select}>
                      {ROLES.filter((r) => r !== "admin" || role === "owner").map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <Button variant="outline" className="h-9">Save</Button>
                  </ActionForm>
                  <ActionForm action={removeMember.bind(null, slug)} success="Member removed" confirm="Remove this member?">
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <Button variant="ghost" className="h-9 text-danger">Remove</Button>
                  </ActionForm>
                </>
              ) : (
                <span className="rounded-full bg-border/60 px-2.5 py-1 text-xs capitalize">{m.role}</span>
              )}
            </div>
          );
        })}
      </Card>

      {canManage && !!invites?.length && (
        <Card className="divide-y divide-border p-0">
          <div className="p-4 text-sm font-medium">Pending invites</div>
          {invites.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <div className="min-w-0 flex-1">
                <div className="truncate">{i.email}</div>
                <div className="text-xs capitalize text-muted">{i.role}</div>
              </div>
              <span className="text-xs text-muted">expires {new Date(i.expires_at).toLocaleDateString()}</span>
              <ActionForm action={revokeInvite.bind(null, slug)} success="Invite revoked" confirm="Revoke this invite?">
                <input type="hidden" name="id" value={i.id} />
                <Button variant="ghost" className="h-8 px-3 text-xs text-danger">Revoke</Button>
              </ActionForm>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
