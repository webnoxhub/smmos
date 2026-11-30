import Link from "next/link";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function AdminWorkspaces() {
  await requireMaster();
  const db = createAdminClient();
  const [{ data: workspaces }, { data: members }, { data: profiles }] = await Promise.all([
    db.from("workspaces").select("id,name,slug,created_at,enabled_platforms").order("created_at", { ascending: false }),
    db.from("workspace_members").select("workspace_id,user_id,role"),
    db.from("profiles").select("id,email"),
  ]);
  const emailOf = new Map((profiles ?? []).map((p) => [p.id as string, p.email as string]));
  const byWs = new Map<string, { user_id: string; role: string; email: string }[]>();
  for (const m of members ?? []) {
    const list = byWs.get(m.workspace_id) ?? [];
    list.push({ user_id: m.user_id, role: m.role, email: emailOf.get(m.user_id) ?? "" });
    byWs.set(m.workspace_id, list);
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Every workspace on the platform. As master you have full rights in all of them.</p>
      {!workspaces?.length ? <Card className="py-10 text-center text-sm text-muted">No workspaces yet.</Card> : (
        <Card className="divide-y divide-border p-0">
          {workspaces.map((w) => {
            const list = byWs.get(w.id) ?? [];
            const owners = list.filter((m) => m.role === "owner").map((m) => m.email).filter(Boolean);
            const owner = owners.length ? owners.join(", ") : "-";
            return (
              <div key={w.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{w.name}</div>
                    <div className="text-xs text-muted">Owner {owner} · {list.length} members · {w.enabled_platforms.length} platforms · created {new Date(w.created_at).toLocaleDateString()}</div>
                  </div>
                  <Link href={`/${w.slug}`}><Button type="button" variant="outline" className="h-8 px-3 text-xs">Open</Button></Link>
                  <Link href={`/master/workspaces/${w.id}/edit`}><Button type="button" className="h-8 px-3 text-xs">Edit</Button></Link>
                  <Link href={`/master/workspaces/${w.id}/audit`}><Button type="button" variant="outline" className="h-8 px-3 text-xs">Audit log</Button></Link>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
