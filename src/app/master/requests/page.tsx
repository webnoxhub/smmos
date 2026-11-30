import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/action-form";
import { setRequestStatus } from "../actions";

const BADGE: Record<string, string> = { new: "bg-info/15 text-info", contacted: "bg-warning/15 text-warning", closed: "bg-border/70 text-muted" };

export default async function AdminRequests() {
  await requireMaster();
  const { data } = await createAdminClient().from("join_requests").select("id,name,email,business,message,status,created_at").order("created_at", { ascending: false }).limit(200);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">People who asked to join from the home page. Reply on their email, then create their workspace.</p>
      {!data?.length ? <Card className="py-10 text-center text-sm text-muted">No requests yet.</Card> : (
        <Card className="divide-y divide-border p-0">
          {data.map((r) => (
            <div key={r.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{r.name}{r.business ? ` · ${r.business}` : ""}</div>
                  <a href={`mailto:${r.email}`} className="text-xs text-primary hover:underline">{r.email}</a>
                  <span className="text-xs text-muted"> · {new Date(r.created_at).toLocaleString()}</span>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs ${BADGE[r.status]}`}>{r.status}</span>
                {r.status !== "contacted" && (
                  <ActionForm action={setRequestStatus} success="Marked as contacted">
                    <input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="contacted" />
                    <Button variant="outline" className="h-8 px-3 text-xs">Contacted</Button>
                  </ActionForm>
                )}
                {r.status !== "closed" && (
                  <ActionForm action={setRequestStatus} success="Closed">
                    <input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="closed" />
                    <Button variant="ghost" className="h-8 px-3 text-xs">Close</Button>
                  </ActionForm>
                )}
              </div>
              {r.message && <p className="whitespace-pre-wrap rounded-xl bg-border/30 p-3 text-sm text-muted">{r.message}</p>}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
