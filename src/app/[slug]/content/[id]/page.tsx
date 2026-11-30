import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/auth";
import { metaConfigured } from "@/lib/meta";
import { linkedinConfigured } from "@/lib/linkedin";
import { createClient } from "@/lib/supabase/server";
import { Composer } from "@/components/composer";
import { utcToLocal } from "@/lib/utils";
import { STATUS } from "@/lib/platforms";
import { loadMedia } from "../media-list";

export default async function EditContent({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const { workspace, role } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const supabase = await createClient();
  const { data: c } = await supabase.from("content_items").select("*").eq("id", id).eq("workspace_id", workspace.id).maybeSingle();
  if (!c) notFound();
  const { data: vs } = await supabase.from("content_variants").select("platform,caption,hashtags,media_ids,account_ids").eq("content_id", id);
  const media = await loadMedia(supabase, workspace.id);
  const { data: accountRows } = await supabase.from("social_accounts").select("id,platform,display_name,status").eq("workspace_id", workspace.id).order("created_at");
  const { data: campaignRows } = await supabase.from("campaigns").select("id,name").eq("workspace_id", workspace.id).order("created_at", { ascending: false });
  const accounts = (accountRows ?? []) as { id: string; platform: string; display_name: string; status: string }[];
  const locked = ["publishing", "published"].includes(c.status);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">Edit post</h1>
        <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS[c.status]?.cls}`}>{STATUS[c.status]?.label}</span>
      </div>
      {locked ? <p className="text-sm text-muted">This post is already published and cannot be edited.</p> : (
        <Composer slug={slug} enabled={workspace.enabled_platforms} media={media} accounts={accounts} metaReady={metaConfigured()} linkedinReady={linkedinConfigured()} canConnect={role === "owner" || role === "admin"} campaigns={campaignRows ?? []} timezone={workspace.timezone}
          initial={{ id, campaign_id: c.campaign_id, title: c.title, scheduled_local: utcToLocal(c.scheduled_at, workspace.timezone), needs_approval: c.needs_approval, review_note: c.review_note, variants: (vs ?? []) as never }} />
      )}
    </div>
  );
}
