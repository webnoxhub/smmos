import { Film, Trash2 } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { ActionForm } from "@/components/action-form";
import { MediaUpload } from "@/components/media-upload";
import { deleteMedia } from "./actions";

export default async function MediaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role } = await requireWorkspace(slug);
  const canEdit = ["owner", "admin", "editor"].includes(role);
  const supabase = await createClient();
  const { data: items } = await supabase.from("media_assets").select("id,path,name,mime,size").eq("workspace_id", workspace.id).order("created_at", { ascending: false });
  const { data: signed } = items?.length
    ? await supabase.storage.from("media").createSignedUrls(items.map((i) => i.path), 3600)
    : { data: [] };
  const urls = new Map<string, string | null>((signed ?? []).map((s) => [s.path ?? "", s.signedUrl]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Media</h1>
          <p className="text-sm text-muted">Images and videos for your posts.</p>
        </div>
        {canEdit && <MediaUpload slug={slug} workspaceId={workspace.id} />}
      </div>
      {!items?.length ? (
        <Card className="py-12 text-center text-sm text-muted">No media yet.</Card>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m) => (
            <Card key={m.id} className="group overflow-hidden p-0">
              <div className="relative aspect-square bg-border/40">
                {m.mime.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls.get(m.path) || undefined} alt={m.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted"><Film size={28} /></div>
                )}
                {canEdit && (
                  <ActionForm action={deleteMedia.bind(null, slug)} success="Media deleted" confirm="Delete this file?" className="absolute right-2 top-2 opacity-0 transition group-hover:opacity-100">
                    <input type="hidden" name="id" value={m.id} />
                    <button className="rounded-lg bg-card p-1.5 text-danger shadow" aria-label="Delete"><Trash2 size={14} /></button>
                  </ActionForm>
                )}
              </div>
              <div className="p-3">
                <div className="truncate text-sm">{m.name}</div>
                <div className="text-xs text-muted">{(m.size / 1024 / 1024).toFixed(1)} MB</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
