import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";

export default async function AdminAudit({ params }: { params: Promise<{ id: string }> }) {
  await requireMaster();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = createAdminClient();
  const [{ data: ws }, { data: rows }] = await Promise.all([
    db.from("workspaces").select("name").eq("id", id).maybeSingle(),
    db.from("audit_logs").select("id,action,email,created_at").eq("workspace_id", id).order("created_at", { ascending: false }).limit(300),
  ]);
  if (!ws) notFound();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Audit log: {ws.name}</h2>
        <Link href="/master/workspaces" className="text-sm text-primary">Back</Link>
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted"><tr><th className="p-3">When</th><th className="p-3">Action</th><th className="p-3">User</th></tr></thead>
          <tbody>
            {(rows ?? []).map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0">
                <td className="whitespace-nowrap p-3 text-muted">{new Date(r.created_at).toLocaleString()}</td>
                <td className="p-3 font-medium">{r.action}</td>
                <td className="p-3">{r.email ?? "-"}</td>
              </tr>
            ))}
            {!rows?.length && <tr><td className="p-4 text-muted" colSpan={3}>No activity yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
