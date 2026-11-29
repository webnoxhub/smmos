import Link from "next/link";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionForm } from "@/components/action-form";
import { addCampaign, deleteCampaign } from "./actions";

export default async function CampaignsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role } = await requireWorkspace(slug);
  const canEdit = ["owner", "admin", "editor"].includes(role);
  const supabase = await createClient();
  const [{ data: campaigns }, { data: items }] = await Promise.all([
    supabase.from("campaigns").select("id,name,created_at").eq("workspace_id", workspace.id).order("created_at", { ascending: false }),
    supabase.from("content_items").select("campaign_id,status").eq("workspace_id", workspace.id).not("campaign_id", "is", null),
  ]);
  const stats = new Map<string, { total: number; published: number }>();
  for (const i of items ?? []) {
    const s = stats.get(i.campaign_id) ?? { total: 0, published: 0 };
    s.total++;
    if (i.status === "published") s.published++;
    stats.set(i.campaign_id, s);
  }
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Campaigns</h1>
        <p className="text-sm text-muted">Group posts that belong to one theme or launch.</p>
      </div>
      {canEdit && (
        <Card>
          <ActionForm action={addCampaign.bind(null, slug)} success="Campaign created" className="flex flex-col gap-2 sm:flex-row">
            <Input name="name" placeholder="Campaign name, for example Eid sale" required className="sm:max-w-sm" />
            <Button type="submit">Create</Button>
          </ActionForm>
        </Card>
      )}
      {!campaigns?.length ? <Card className="py-10 text-center text-sm text-muted">No campaigns yet.</Card> : (
        <Card className="divide-y divide-border p-0">
          {campaigns.map((c) => {
            const s = stats.get(c.id) ?? { total: 0, published: 0 };
            return (
              <div key={c.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <Link href={`/w/${slug}/content?c=${c.id}`} className="block truncate font-medium hover:text-primary">{c.name}</Link>
                  <div className="text-xs text-muted">{s.total} posts, {s.published} published</div>
                </div>
                {canEdit && (
                  <ActionForm action={deleteCampaign.bind(null, slug)} success="Campaign deleted" confirm="Delete this campaign? Its posts stay.">
                    <input type="hidden" name="id" value={c.id} />
                    <Button variant="ghost" className="h-8 px-3 text-xs text-danger">Delete</Button>
                  </ActionForm>
                )}
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
