"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PLATFORMS } from "@/lib/platforms";
import { createWorkspace } from "@/app/workspaces/actions";

export function CreateWorkspaceForm() {
  const [state, action, pending] = useActionState(createWorkspace, {} as { error?: string });
  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="name">Business name</Label>
        <Input id="name" name="name" placeholder="Webnox Hub" required />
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
