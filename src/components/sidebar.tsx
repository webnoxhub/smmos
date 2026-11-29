"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDays, FileText, ImageIcon, LayoutDashboard, Link2, Megaphone, Menu, ScrollText, Send, Settings, Sparkles, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS: { href: string; label: string; icon: typeof Send; soon?: boolean; adminOnly?: boolean }[] = [
  { href: "", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/content", label: "Content", icon: FileText },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/media", label: "Media", icon: ImageIcon },
  { href: "/ai", label: "AI Studio", icon: Sparkles },
  { href: "/accounts", label: "Accounts", icon: Link2 },
  { href: "/publishing", label: "Publishing", icon: Send },
  { href: "/team", label: "Team", icon: Users },
  { href: "/audit", label: "Audit log", icon: ScrollText, adminOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export function Sidebar({ slug, role, children }: { slug: string; role: string; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const base = `/w/${slug}`;
  const items = ITEMS.filter((i) => !i.adminOnly || role === "owner" || role === "admin");
  const nav = (
    <nav className="space-y-1">
      {items.map((i) => {
        const href = base + i.href;
        const active = i.href === "" ? path === base : path.startsWith(href);
        const Icon = i.icon;
        const cls = cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm", active ? "bg-primary/10 font-medium text-primary" : "text-muted hover:bg-border/40", i.soon && "opacity-50 pointer-events-none");
        return (
          <Link key={i.label} href={href} onClick={() => setOpen(false)} className={cls}>
            <Icon size={18} /> {i.label}
            {i.soon && <span className="ml-auto text-[10px] uppercase">soon</span>}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <>
      <button className="fixed left-3 top-3 z-40 rounded-xl border border-border bg-card p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
      <aside className={cn("fixed inset-y-0 left-0 z-30 w-64 border-r border-border bg-card p-4 pt-16 transition-transform md:static md:translate-x-0 md:pt-4", open ? "translate-x-0" : "-translate-x-full")}>
        {children}
        {nav}
      </aside>
    </>
  );
}
