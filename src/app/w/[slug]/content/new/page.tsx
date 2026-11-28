import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Composer } from "@/components/composer";
import { loadMedia } from "../media-list";

export default async function NewContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const supabase = await createClient();
  const media = await loadMedia(supabase, workspace.id);
  const { data: accountRows } = await supabase.from("social_accounts").select("id,platform,display_name,status").eq("workspace_id", workspace.id).order("created_at");
  const accounts = (accountRows ?? []) as { id: string; platform: string; display_name: string; status: string }[];
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">New post</h1>
      <Composer slug={slug} enabled={workspace.enabled_platforms} media={media} accounts={accounts} timezone={workspace.timezone} />
    </div>
  );
}
