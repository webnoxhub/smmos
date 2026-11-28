import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { CopyText } from "@/components/copy-text";
import { JOB_STATUS, platformName } from "@/lib/platforms";
import { markPublishedManually, retryJob } from "./actions";

export default async function PublishingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role } = await requireWorkspace(slug);
  const canEdit = ["owner", "admin", "editor"].includes(role);
  const supabase = await createClient();
  const { data: jobs } = await supabase
    .from("publish_jobs")
    .select("id,platform,status,run_at,attempts,last_error,published_manually,content_id,social_accounts(display_name),content_items(title)")
    .eq("workspace_id", workspace.id).order("updated_at", { ascending: false }).limit(100);
  const contentIds = [...new Set((jobs ?? []).filter((j) => j.status === "manual_required").map((j) => j.content_id))];
  const { data: variants } = contentIds.length
    ? await supabase.from("content_variants").select("content_id,platform,caption,hashtags").in("content_id", contentIds)
    : { data: [] };
  const text = new Map((variants ?? []).map((v) => [`${v.content_id}:${v.platform}`, [v.caption, v.hashtags].filter(Boolean).join("\n\n")]));
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: workspace.timezone, dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Publishing</h1>
        <p className="text-sm text-muted">Each platform runs as its own job. One failure never sends the others again.</p>
      </div>
      {!jobs?.length ? <Card className="py-10 text-center text-sm text-muted">No publishing jobs yet. Schedule a post or press Publish now.</Card> : (
        <Card className="divide-y divide-border p-0">
          {jobs.map((j) => {
            const acc = j.social_accounts as unknown as { display_name: string } | null;
            const item = j.content_items as unknown as { title: string } | null;
            const s = JOB_STATUS[j.status];
            return (
              <div key={j.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{item?.title}</div>
                    <div className="text-xs text-muted">{platformName(j.platform)}{acc ? ` · ${acc.display_name}` : ""} · {fmt.format(new Date(j.run_at))}</div>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs ${s?.cls}`}>{j.published_manually ? "Published manually" : s?.label}</span>
                </div>
                {j.last_error && <p className="text-xs text-danger">{j.last_error}</p>}
                {canEdit && j.status === "manual_required" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyText text={text.get(`${j.content_id}:${j.platform}`) ?? ""} />
                    <ActionForm action={markPublishedManually.bind(null, slug)} success="Marked as published">
                      <input type="hidden" name="id" value={j.id} />
                      <Button variant="outline" className="h-8 px-3 text-xs">I posted it</Button>
                    </ActionForm>
                  </div>
                )}
                {canEdit && j.status === "failed" && (
                  <ActionForm action={retryJob.bind(null, slug)} success="Retrying"><input type="hidden" name="id" value={j.id} /><Button variant="outline" className="h-8 px-3 text-xs">Retry</Button></ActionForm>
                )}
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
