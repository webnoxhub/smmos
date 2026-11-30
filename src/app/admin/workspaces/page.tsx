import Link from "next/link";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/action-form";
import { joinWorkspace, leaveWorkspace } from "../actions";

export default async function AdminWorkspaces() {
  const master = await requireMaster();
  const db = createAdminClient();
  const [{ data: workspaces }, { data: members }] = await Promise.all([
    db.from("workspaces").select("id,name,slug,created_at,enabled_platforms").order("created_at", { ascending: false }),
    db.from("workspace_members").select("workspace_id,user_id,role,profiles(email)"),
  ]);
  const byWs = new Map<string, { user_id: string; role: string; email: string }[]>();
  for (const m of members ?? []) {
    const list = byWs.get(m.workspace_id) ?? [];
    list.push({ user_id: m.user_id, role: m.role, email: (m.profiles as unknown as { email: string } | null)?.email ?? "" });
    byWs.set(m.workspace_id, list);
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Every workspace on the platform. Opening one is read only. Join as owner if you need to change something. That is written to the audit log.</p>
      {!workspaces?.length ? <Card className="py-10 text-center text-sm text-muted">No workspaces yet.</Card> : (
        <Card className="divide-y divide-border p-0">
          {workspaces.map((w) => {
            const list = byWs.get(w.id) ?? [];
            const owner = list.find((m) => m.role === "owner")?.email ?? "-";
            const joined = list.some((m) => m.user_id === master.id);
            return (
              <div key={w.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{w.name}</div>
                    <div className="text-xs text-muted">Owner {owner} · {list.length} members · {w.enabled_platforms.length} platforms · created {new Date(w.created_at).toLocaleDateString()}</div>
                  </div>
                  <Link href={`/w/${w.slug}`}><Button type="button" variant="outline" className="h-8 px-3 text-xs">Open</Button></Link>
                  <Link href={`/admin/workspaces/${w.id}/audit`}><Button type="button" variant="outline" className="h-8 px-3 text-xs">Audit log</Button></Link>
                  {joined ? (
                    <ActionForm action={leaveWorkspace} success="You left the workspace" confirm="Leave this workspace?">
                      <input type="hidden" name="workspace_id" value={w.id} />
                      <Button variant="ghost" className="h-8 px-3 text-xs">Leave</Button>
                    </ActionForm>
                  ) : (
                    <ActionForm action={joinWorkspace} success="You joined as owner" confirm="Join this workspace as owner? This is written to its audit log.">
                      <input type="hidden" name="workspace_id" value={w.id} />
                      <Button className="h-8 px-3 text-xs">Join as owner</Button>
                    </ActionForm>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
