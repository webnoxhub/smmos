import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/action-form";
import { lockAccount, unlockAccount } from "../actions";

export default async function AdminUsers() {
  const master = await requireMaster();
  const db = createAdminClient();
  const [{ data: users }, { data: sec }, { data: members }] = await Promise.all([
    db.from("profiles").select("id,email,full_name,is_master,created_at").order("created_at", { ascending: false }),
    db.from("login_security").select("email,state"),
    db.from("workspace_members").select("user_id"),
  ]);
  const state = new Map((sec ?? []).map((s) => [s.email as string, s.state as string]));
  const counts = new Map<string, number>();
  for (const m of members ?? []) counts.set(m.user_id, (counts.get(m.user_id) ?? 0) + 1);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Everyone with an account. Lock stops a person from logging in. Only you can unlock.</p>
      <Card className="divide-y divide-border p-0">
        {(users ?? []).map((u) => {
          const st = state.get(u.email) ?? "active";
          return (
            <div key={u.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 truncate text-sm font-medium">
                  {u.full_name || u.email}
                  {u.is_master && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">master</span>}
                </div>
                <div className="truncate text-xs text-muted">{u.email} · {counts.get(u.id) ?? 0} workspaces · joined {new Date(u.created_at).toLocaleDateString()}</div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs ${st === "locked" ? "bg-danger/10 text-danger" : st === "frozen" ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}`}>{st}</span>
              {u.id !== master.id && (st === "active" ? (
                <ActionForm action={lockAccount} success="Account locked" confirm={`Lock ${u.email}? They will not be able to log in.`}>
                  <input type="hidden" name="email" value={u.email} />
                  <Button variant="ghost" className="h-8 px-3 text-xs text-danger">Lock</Button>
                </ActionForm>
              ) : (
                <ActionForm action={unlockAccount} success="Account unlocked">
                  <input type="hidden" name="email" value={u.email} />
                  <Button variant="outline" className="h-8 px-3 text-xs">Unlock</Button>
                </ActionForm>
              ))}
            </div>
          );
        })}
      </Card>
    </div>
  );
}
