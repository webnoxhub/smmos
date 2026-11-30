"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkWorkspace } from "@/app/home-actions";

export function EnterWorkspace() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const [host, setHost] = useState("");
  useEffect(() => setHost(window.location.host), []);

  function go(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await checkWorkspace(value);
      if (res.slug) router.push(`/${res.slug}`);
      else setError(res.error ?? "Workspace not found.");
    });
  }

  return (
    <div className="w-full">
      <Button type="button" variant="outline" className="h-11 px-5" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Building2 size={16} /> I already have a workspace
      </Button>
      {open && (
        <form onSubmit={go} className="mt-3 w-full max-w-md space-y-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <label htmlFor="ws" className="text-sm font-medium">Your workspace address</label>
          <div className="flex items-center overflow-hidden rounded-xl border border-border bg-background focus-within:ring-2 focus-within:ring-primary/40">
            <span className="select-none whitespace-nowrap bg-border/40 px-3 py-2.5 text-sm text-muted">{host}/</span>
            <input id="ws" autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="wh" required
              className="h-10 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none" />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>Enter your workspace <ArrowRight size={16} /></Button>
        </form>
      )}
    </div>
  );
}
