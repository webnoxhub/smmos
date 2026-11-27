import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Composer } from "@/components/composer";
import { loadMedia } from "../media-list";

export default async function NewContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const supabase = await createClient();
  const media = await loadMedia(supabase, workspace.id);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">New post</h1>
      <Composer slug={slug} enabled={workspace.enabled_platforms} media={media} />
    </div>
  );
}
