import Link from "next/link";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import CountUp from "@/components/react-bits/CountUp";
import { STATUS } from "@/lib/platforms";

export default async function Dashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role } = await requireWorkspace(slug);
  const supabase = await createClient();
  const count = async (status: string) =>
    (await supabase.from("content_items").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id).eq("status", status)).count ?? 0;
  const [scheduled, published, pending, drafts, upcoming] = await Promise.all([
    count("scheduled"), count("published"), count("pending_review"), count("draft"),
    supabase.from("content_items").select("id,title,status,scheduled_at").eq("workspace_id", workspace.id)
      .gte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(5),
  ]);
  const stats = [
    { label: "Scheduled", value: scheduled, dot: "bg-info" },
    { label: "Published", value: published, dot: "bg-success" },
    { label: "Pending review", value: pending, dot: "bg-warning" },
    { label: "Drafts", value: drafts, dot: "bg-muted" },
  ];
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: workspace.timezone, dateStyle: "medium", timeStyle: "short" });
  const canEdit = ["owner", "admin", "editor"].includes(role);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{workspace.name}</h1>
        <p className="text-sm text-muted">Overview</p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className="flex items-center gap-2 text-sm text-muted"><span className={`h-2 w-2 rounded-full ${s.dot}`} />{s.label}</div>
            <div className="mt-2 text-3xl font-semibold"><CountUp to={s.value} /></div>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-medium">Upcoming</h2>
          {!upcoming.data?.length ? <p className="text-sm text-muted">No scheduled posts.</p> : (
            <ul className="divide-y divide-border">
              {upcoming.data.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  {canEdit ? <Link href={`/w/${slug}/content/${p.id}`} className="truncate hover:text-primary">{p.title}</Link> : <span className="truncate">{p.title}</span>}
                  <span className="shrink-0 text-xs text-muted">{fmt.format(new Date(p.scheduled_at!))}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${STATUS[p.status]?.cls}`}>{STATUS[p.status]?.label}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-1 font-medium">AI insights</h2>
          <p className="text-sm text-muted">Not enough data yet. Insights appear after real posts are published.</p>
        </Card>
      </div>
    </div>
  );
}
