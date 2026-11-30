"use client";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PLATFORMS } from "@/lib/platforms";
import { cleanSlug } from "@/lib/slug";
import { createWorkspace } from "@/app/workspaces/actions";

export function CreateWorkspaceForm() {
  const [state, action, pending] = useActionState(createWorkspace, {} as { error?: string });
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [host, setHost] = useState("");
  useEffect(() => setHost(window.location.host), []);
  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="name">Business name</Label>
        <Input id="name" name="name" placeholder="Webnox Hub" required value={name}
          onChange={(e) => { setName(e.target.value); if (!touched) setSlug(cleanSlug(e.target.value)); }} />
      </div>
      <div>
        <Label htmlFor="slug">Workspace address</Label>
        <div className="flex items-center overflow-hidden rounded-xl border border-border bg-card focus-within:ring-2 focus-within:ring-primary/40">
          <span className="select-none whitespace-nowrap bg-border/40 px-3 py-2.5 text-sm text-muted">{host}/</span>
          <input id="slug" name="slug" value={slug} required placeholder="wh" maxLength={30}
            onChange={(e) => { setTouched(true); setSlug(cleanSlug(e.target.value)); }}
            className="h-10 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none" />
        </div>
        <p className="mt-1 text-xs text-muted">Short and easy, for example wh. Small letters, numbers and hyphens. The team opens the workspace here.</p>
      </div>
      <div>
        <Label>Platforms to enable</Label>
        <div className="grid grid-cols-2 gap-2">
          {PLATFORMS.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-border p-2.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5">
              <input type="checkbox" name="platforms" value={p.id} className="accent-[var(--primary)]" />
              {p.name}
            </label>
          ))}
        </div>
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Creating..." : "Create workspace"}</Button>
    </form>
  );
}
