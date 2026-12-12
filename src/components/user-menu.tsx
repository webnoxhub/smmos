"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { logout } from "@/app/(auth)/actions";

export function UserMenu({ email, name }: { email: string; name: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const initial = (name || email).trim().charAt(0).toUpperCase();
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-label="Account menu" className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary transition hover:bg-primary/20">{initial}</button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-60 rounded-2xl border border-border bg-card p-1.5 shadow-xl">
          <div className="px-2.5 py-2"><div className="truncate text-sm font-medium">{name || "Your account"}</div><div className="truncate text-xs text-muted">{email}</div></div>
          <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm hover:bg-border/50"><UserRound size={16} /> My account</Link>
          <form action={logout}><button className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-danger hover:bg-border/50"><LogOut size={16} /> Log out</button></form>
        </div>
      )}
    </div>
  );
}
