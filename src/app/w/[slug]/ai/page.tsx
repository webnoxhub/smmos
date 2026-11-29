import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { AiStudio } from "@/components/ai-studio";
import { PLATFORMS } from "@/lib/platforms";

export default async function AiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const supabase = await createClient();
  const { data: posts } = await supabase.from("content_items").select("id,title").eq("workspace_id", workspace.id).order("updated_at", { ascending: false }).limit(50);
  const platforms = PLATFORMS.filter((p) => workspace.enabled_platforms.includes(p.id)).map((p) => ({ id: p.id as string, name: p.name as string }));
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">AI Studio</h1>
        <p className="text-sm text-muted">Write captions, find posting times and check posts. The AI only suggests, you decide.</p>
      </div>
      {!platforms.length ? <Card className="text-sm text-muted">Turn on a platform in Settings first.</Card> : <AiStudio slug={slug} platforms={platforms} posts={posts ?? []} />}
    </div>
  );
}
