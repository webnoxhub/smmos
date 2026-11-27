"use client";
import { useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { registerMedia } from "@/app/w/[slug]/media/actions";

const MAX = 100 * 1024 * 1024;

export function MediaUpload({ slug, workspaceId }: { slug: string; workspaceId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [, start] = useTransition();
  const router = useRouter();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    for (const f of Array.from(files)) {
      if (!/^(image|video)\//.test(f.type)) { setError(`${f.name}: only images and videos`); continue; }
      if (f.size > MAX) { setError(`${f.name}: max 100 MB`); continue; }
      const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${workspaceId}/${crypto.randomUUID()}-${safe}`;
      const up = await supabase.storage.from("media").upload(path, f, { contentType: f.type });
      if (up.error) { setError(up.error.message); continue; }
      const res = await registerMedia(slug, { path, name: f.name, mime: f.type, size: f.size });
      if (res.error) setError(res.error);
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    start(() => router.refresh());
  }

  return (
    <div>
      <input ref={input} type="file" multiple accept="image/*,video/*" hidden onChange={(e) => onFiles(e.target.files)} />
      <Button onClick={() => input.current?.click()} disabled={busy}>
        <Upload size={16} /> {busy ? "Uploading..." : "Upload"}
      </Button>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
