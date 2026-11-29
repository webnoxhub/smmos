import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STATUS, platformName } from "@/lib/platforms";
import { approveContent, deleteContent, publishNow, requestChanges } from "./actions";

const FILTERS = ["all", "draft", "pending_review", "ready", "scheduled", "published"];

export default async function ContentPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ s?: string; c?: string }> }) {
  const { slug } = await params;
  const { s = "all", c: campaignId } = await searchParams;
  const { workspace, role } = await requireWorkspace(slug);
  const canEdit = ["owner", "admin", "editor"].includes(role);
  const canReview = ["owner", "admin", "approver"].includes(role);
  const supabase = await createClient();
  let q = supabase.from("content_items").select("id,title,status,scheduled_at,review_note,content_variants(platform)").eq("workspace_id", workspace.id).order("updated_at", { ascending: false }).limit(100);
  if (s !== "all" && FILTERS.includes(s)) q = q.eq("status", s);
  if (campaignId && /^[0-9a-f-]{36}$/.test(campaignId)) q = q.eq("campaign_id", campaignId);
  const { data: items } = await q;
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: workspace.timezone, dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Content</h1>
          <p className="text-sm text-muted">All posts in one place.</p>
        </div>
        <div className="flex items-center gap-2">
          <a href={`/w/${slug}/export`} download><Button variant="outline" type="button"><Download size={16} /> Export CSV</Button></a>
          {canEdit && <Link href={`/w/${slug}/content/new`}><Button><Plus size={16} /> New post</Button></Link>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link key={f} href={`/w/${slug}/content?s=${f}${campaignId ? `&c=${campaignId}` : ""}`}
            className={`rounded-xl px-3 py-1.5 text-sm ${s === f ? "bg-primary text-primary-fg" : "bg-border/50 hover:bg-border"}`}>
            {f === "all" ? "All" : STATUS[f].label}
          </Link>
        ))}
      </div>
      {!items?.length ? <Card className="py-12 text-center text-sm text-muted">Nothing here yet.</Card> : (
        <Card className="divide-y divide-border p-0">
          {items.map((c) => {
            const plats = (c.content_variants as { platform: string }[]).map((v) => platformName(v.platform)).join(", ");
            return (
              <div key={c.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  {canEdit ? <Link href={`/w/${slug}/content/${c.id}`} className="block truncate font-medium hover:text-primary">{c.title}</Link> : <div className="truncate font-medium">{c.title}</div>}
                  <div className="truncate text-xs text-muted">{plats || "No platform"}{c.scheduled_at ? ` · ${fmt.format(new Date(c.scheduled_at))}` : ""}</div>
                  {c.review_note && c.status === "draft" && <div className="text-xs text-warning">Changes needed: {c.review_note}</div>}
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS[c.status]?.cls}`}>{STATUS[c.status]?.label}</span>
                {canReview && c.status === "pending_review" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <ActionForm action={approveContent.bind(null, slug)} success="Post approved"><input type="hidden" name="id" value={c.id} /><Button className="h-8 px-3 text-xs">Approve</Button></ActionForm>
                    <ActionForm action={requestChanges.bind(null, slug)} success="Sent back for changes" className="flex gap-1">
                      <input type="hidden" name="id" value={c.id} />
                      <Input name="note" placeholder="What to change" className="h-8 w-36 text-xs" />
                      <Button variant="outline" className="h-8 px-3 text-xs">Send back</Button>
                    </ActionForm>
                  </div>
                )}
                {canEdit && ["ready", "scheduled"].includes(c.status) && (
                  <ActionForm action={publishNow.bind(null, slug)} success="Publishing started" confirm="Publish this post now?"><input type="hidden" name="id" value={c.id} /><Button variant="outline" className="h-8 px-3 text-xs">Publish now</Button></ActionForm>
                )}
                {canEdit && !["publishing", "published"].includes(c.status) && (
                  <ActionForm action={deleteContent.bind(null, slug)} success="Post deleted" confirm="Delete this post?"><input type="hidden" name="id" value={c.id} /><Button variant="ghost" className="h-8 px-3 text-xs text-danger">Delete</Button></ActionForm>
                )}
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
