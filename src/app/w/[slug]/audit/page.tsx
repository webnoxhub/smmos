import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";

export default async function AuditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug, ["owner", "admin"]);
  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_logs").select("id,action,email,details,created_at")
    .eq("workspace_id", workspace.id).order("created_at", { ascending: false }).limit(200);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Audit log</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted"><tr><th className="p-3">When</th><th className="p-3">Action</th><th className="p-3">User</th></tr></thead>
          <tbody>
            {(data ?? []).map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0">
                <td className="whitespace-nowrap p-3 text-muted">{new Date(r.created_at).toLocaleString()}</td>
                <td className="p-3 font-medium">{r.action}</td>
                <td className="p-3">{r.email ?? "-"}</td>
              </tr>
            ))}
            {!data?.length && <tr><td className="p-4 text-muted" colSpan={3}>No activity yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
