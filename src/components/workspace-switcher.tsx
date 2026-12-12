"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Ws = { name: string; slug: string };

// Like a brand picker: shows the current business and lets you jump to another one.
export function WorkspaceSwitcher({ current, all, isMaster }: { current: Ws; all: Ws[]; isMaster: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const initial = current.name.trim().charAt(0).toUpperCase() || "W";

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-2.5 py-1.5 text-sm font-medium transition hover:border-primary/40">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-semibold text-white">{initial}</span>
        <span className="max-w-[9rem] truncate sm:max-w-[14rem]">{current.name}</span>
        <ChevronDown size={15} className={cn("text-muted transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 w-64 rounded-2xl border border-border bg-card p-1.5 shadow-xl">
          <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">{isMaster ? "All workspaces" : "Your workspaces"}</div>
          <div className="max-h-72 overflow-y-auto">
            {all.map((w) => (
              <Link key={w.slug} href={`/${w.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm hover:bg-border/50">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">{w.name.trim().charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1 truncate">{w.name}<span className="block truncate text-xs text-muted">/{w.slug}</span></span>
                {w.slug === current.slug && <Check size={15} className="text-primary" />}
              </Link>
            ))}
          </div>
          {isMaster && <Link href="/master" onClick={() => setOpen(false)} className="mt-1 block rounded-xl border-t border-border px-2.5 py-2 text-sm text-primary hover:bg-border/50">Open master panel</Link>}
        </div>
      )}
    </div>
  );
}
