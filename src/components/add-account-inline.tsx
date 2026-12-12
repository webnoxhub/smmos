"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/action-form";
import { addAccount } from "@/app/[slug]/accounts/actions";

// For platforms that cannot log in yet. You add the account by name and post by hand.
export function AddAccountInline({ slug, platform, label }: { slug: string; platform: string; label: string }) {
  const [open, setOpen] = useState(false);
  if (!open) return <Button type="button" variant="outline" className="h-9 w-full" onClick={() => setOpen(true)}><Plus size={15} /> {label}</Button>;
  return (
    <ActionForm action={addAccount.bind(null, slug)} success="Account added" className="flex w-full gap-1.5">
      <input type="hidden" name="platform" value={platform} />
      <input name="name" autoFocus required minLength={2} placeholder="Page or profile name" className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
      <Button type="submit" className="h-9 px-3">Add</Button>
    </ActionForm>
  );
}
