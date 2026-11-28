import Link from "next/link";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { unlockAccount, markAlertsRead } from "./actions";

export default async function AdminPage() {
  const master = await requireMaster();
  const db = createAdminClient();
  const [{ data: sec }, { data: alerts }, { data: logins }] = await Promise.all([
    db.from("login_security").select("*").neq("state", "active").order("updated_at", { ascending: false }),
    db.from("notifications").select("id,title,body,created_at,read_at").eq("user_id", master.id).order("created_at", { ascending: false }).limit(20),
    db.from("audit_logs").select("id,action,email,created_at").like("action", "auth.%").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Security</h1>
        <Link href="/workspaces" className="text-sm text-primary">Back to workspaces</Link>
      </div>

      <Card>
        <h2 className="mb-3 font-semibold">Frozen and locked accounts</h2>
        {!sec?.length && <p className="text-sm text-muted">None right now.</p>}
        <div className="space-y-2">
          {sec?.map((r) => (
            <div key={r.email} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3 text-sm">
              <span className="font-medium">{r.email}</span>
              <span className={r.state === "locked" ? "rounded-full bg-danger/10 px-2 py-0.5 text-danger" : "rounded-full bg-warning/10 px-2 py-0.5 text-warning"}>{r.state}</span>
              <span className="text-muted">retries used {r.freeze_tries}/5</span>
              <ActionForm action={unlockAccount} success="Account unlocked" confirm="Unlock this account?" className="ml-auto">
                <input type="hidden" name="email" value={r.email} />
                <Button variant="outline">Unlock</Button>
              </ActionForm>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Alerts</h2>
          <ActionForm action={markAlertsRead} success="Alerts marked as read"><Button variant="ghost">Mark all read</Button></ActionForm>
        </div>
        {!alerts?.length && <p className="text-sm text-muted">No alerts.</p>}
        <ul className="space-y-2 text-sm">
          {alerts?.map((a) => (
            <li key={a.id} className={a.read_at ? "text-muted" : "font-medium"}>
              {a.title}: {a.body} <span className="text-xs text-muted">{new Date(a.created_at).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="mb-3 font-semibold">Login activity</h2>
        <table className="w-full text-left text-sm">
          <tbody>
            {logins?.map((l) => (
              <tr key={l.id} className="border-b border-border last:border-0">
                <td className="whitespace-nowrap py-2 text-muted">{new Date(l.created_at).toLocaleString()}</td>
                <td className="px-3 py-2 font-medium">{l.action}</td>
                <td className="py-2">{l.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </main>
  );
}
