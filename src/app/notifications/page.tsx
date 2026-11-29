import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/action-form";
import { markAllRead } from "./actions";

const dot = { info: "bg-info", warning: "bg-warning", critical: "bg-danger" } as Record<string, string>;

export default async function NotificationsPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("id,title,body,severity,read_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 p-4 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        <div className="flex items-center gap-3">
          <ActionForm action={markAllRead} success="All marked as read"><Button variant="outline" className="h-8 px-3 text-xs">Mark all read</Button></ActionForm>
          <Link href="/workspaces" className="text-sm text-primary">Back</Link>
        </div>
      </div>
      {!data?.length ? <Card className="py-10 text-center text-sm text-muted">Nothing yet.</Card> : (
        <Card className="divide-y divide-border p-0">
          {data.map((n) => (
            <div key={n.id} className="flex gap-3 p-4">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot[n.severity] ?? "bg-muted"}`} />
              <div className="min-w-0 flex-1">
                <div className={`text-sm ${n.read_at ? "text-muted" : "font-medium"}`}>{n.title}</div>
                {n.body && <div className="text-sm text-muted">{n.body}</div>}
                <div className="mt-0.5 text-xs text-muted">{new Date(n.created_at).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </Card>
      )}
    </main>
  );
}
