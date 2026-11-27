import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/copy-button";
import { changeRole, inviteMember, removeMember, revokeInvite } from "./actions";

const ROLES = ["admin", "editor", "approver", "viewer"];
const select = "h-9 rounded-xl border border-border bg-card px-2 text-sm";

export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role, user } = await requireWorkspace(slug);
  const canManage = role === "owner" || role === "admin";
  const supabase = await createClient();
  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.from("workspace_members").select("user_id, role, profiles(email, full_name)").eq("workspace_id", workspace.id).order("created_at"),
    canManage
      ? supabase.from("workspace_invites").select("id,email,role,token,expires_at").eq("workspace_id", workspace.id).is("accepted_at", null).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; email: string; role: string; token: string; expires_at: string }[] }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Team</h1>
        <p className="text-sm text-muted">People who can work in {workspace.name}.</p>
      </div>

      {canManage && (
        <Card>
          <h2 className="mb-3 font-medium">Invite someone</h2>
          <form action={inviteMember.bind(null, slug)} className="flex flex-col gap-2 sm:flex-row">
            <Input name="email" type="email" placeholder="email@example.com" required className="sm:max-w-xs" />
            <select name="role" defaultValue="editor" className={select}>
              {ROLES.filter((r) => r !== "admin" || role === "owner").map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <Button type="submit">Create invite</Button>
          </form>
          <p className="mt-2 text-xs text-muted">Copy the invite link and send it to them. It works for 7 days and only for that email.</p>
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
                  <form action={changeRole.bind(null, slug)} className="flex items-center gap-2">
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <select name="role" defaultValue={m.role} className={select}>
                      {ROLES.filter((r) => r !== "admin" || role === "owner").map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <Button variant="outline" className="h-9">Save</Button>
                  </form>
                  <form action={removeMember.bind(null, slug)}>
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <Button variant="ghost" className="h-9 text-danger">Remove</Button>
                  </form>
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
              <CopyButton path={`/invite/${i.token}`} />
              <form action={revokeInvite.bind(null, slug)}>
                <input type="hidden" name="id" value={i.id} />
                <Button variant="ghost" className="h-8 px-3 text-xs text-danger">Revoke</Button>
              </form>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
