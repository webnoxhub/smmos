import Link from "next/link";
import { ArrowRight, Building2, Inbox, ShieldAlert, Users } from "lucide-react";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function MasterHome() {
  const master = await requireMaster();
  const db = createAdminClient();
  const head = { count: "exact" as const, head: true };
  const [ws, users, newReq, locked, alerts, recent, wsNames] = await Promise.all([
    db.from("workspaces").select("id", head),
    db.from("profiles").select("id", head),
    db.from("join_requests").select("id", head).eq("status", "new"),
    db.from("login_security").select("email", head).neq("state", "active"),
    db.from("notifications").select("id", head).eq("user_id", master.id).eq("severity", "critical").is("read_at", null),
    db.from("audit_logs").select("id,action,email,workspace_id,created_at").order("created_at", { ascending: false }).limit(8),
    db.from("workspaces").select("id,name,slug"),
  ]);
  const nameOf = new Map((wsNames.data ?? []).map((w) => [w.id as string, w.name as string]));

  const cards = [
    { href: "/master/workspaces", label: "Workspaces", value: ws.count ?? 0, icon: Building2, tone: "text-primary bg-primary/10" },
    { href: "/master/users", label: "Users", value: users.count ?? 0, icon: Users, tone: "text-info bg-info/15" },
    { href: "/master/requests", label: "New requests", value: newReq.count ?? 0, icon: Inbox, tone: "text-warning bg-warning/15" },
    { href: "/master/security", label: "Locked or frozen", value: locked.count ?? 0, icon: ShieldAlert, tone: "text-danger bg-danger/15" },
  ];
  const attention: { text: string; href: string }[] = [];
  if (newReq.count) attention.push({ text: `${newReq.count} new join request${newReq.count > 1 ? "s" : ""} waiting`, href: "/master/requests" });
  if (locked.count) attention.push({ text: `${locked.count} account${locked.count > 1 ? "s are" : " is"} frozen or locked`, href: "/master/security" });
  if (alerts.count) attention.push({ text: `${alerts.count} unread security alert${alerts.count > 1 ? "s" : ""}`, href: "/master/security" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="text-sm text-muted">Everything on Webnox Social, in one place.</p>
        </div>
        <Link href="/master/create"><Button type="button">New workspace <ArrowRight size={16} /></Button></Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href}>
            <Card className="h-full transition hover:-translate-y-0.5 hover:shadow-md">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.tone}`}><c.icon size={18} /></span>
              <div className="mt-3 text-3xl font-semibold">{c.value}</div>
              <div className="text-sm text-muted">{c.label}</div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-medium">Needs your attention</h2>
          {!attention.length ? <p className="text-sm text-muted">All clear.</p> : (
            <ul className="divide-y divide-border">
              {attention.map((a) => (
                <li key={a.text}><Link href={a.href} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-primary">{a.text}<ArrowRight size={15} className="text-muted" /></Link></li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Recent activity</h2>
          {!recent.data?.length ? <p className="text-sm text-muted">Nothing yet.</p> : (
            <ul className="divide-y divide-border text-sm">
              {recent.data.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 truncate"><span className="font-medium">{r.action}</span><span className="text-muted"> · {r.email ?? (r.workspace_id ? nameOf.get(r.workspace_id) : null) ?? "-"}</span></span>
                  <span className="shrink-0 text-xs text-muted">{new Date(r.created_at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
