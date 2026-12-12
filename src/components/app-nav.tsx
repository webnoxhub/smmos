"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, ImageIcon, Link2, Settings, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/logo";

type Item = { label: string; href: string; icon: typeof Home; match: string[] };

// Six places only. The planner and the settings each hold their own tabs.
export function AppNav({ slug, role }: { slug: string; role: string }) {
  const path = usePathname();
  const base = `/${slug}`;
  const admin = role === "owner" || role === "admin";
  const items: Item[] = [
    { label: "Home", href: base, icon: Home, match: [] },
    { label: "Planner", href: `${base}/calendar`, icon: CalendarDays, match: ["/calendar", "/content", "/publishing", "/campaigns"] },
    { label: "Media", href: `${base}/media`, icon: ImageIcon, match: ["/media"] },
    { label: "AI", href: `${base}/ai`, icon: Sparkles, match: ["/ai"] },
    { label: "Connections", href: `${base}/accounts`, icon: Link2, match: ["/accounts", "/connect"] },
    { label: "Settings", href: admin ? `${base}/settings` : `${base}/team`, icon: Settings, match: ["/settings", "/team", "/audit"] },
  ];
  const isActive = (i: Item) => (i.match.length === 0 ? path === base : i.match.some((m) => path.startsWith(base + m)));

  return (
    <>
      {/* desktop rail */}
      <nav aria-label="Main" className="fixed inset-y-0 left-0 z-30 hidden w-[84px] flex-col items-center gap-1 border-r border-border bg-card py-4 pt-20 md:flex">
        <Link href={base} aria-label="Home" className="absolute left-1/2 top-4 -translate-x-1/2"><LogoMark size={38} /></Link>
        {items.map((i) => {
          const on = isActive(i);
          return (
            <Link key={i.label} href={i.href} className={cn("group flex w-[68px] flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[11px] font-medium transition", on ? "bg-primary/10 text-primary" : "text-muted hover:bg-border/50 hover:text-foreground")}>
              <i.icon size={21} strokeWidth={on ? 2.4 : 2} />
              {i.label}
            </Link>
          );
        })}
      </nav>
      {/* phone bar */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {items.map((i) => {
          const on = isActive(i);
          return (
            <Link key={i.label} href={i.href} className={cn("flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium", on ? "text-primary" : "text-muted")}>
              <i.icon size={20} strokeWidth={on ? 2.4 : 2} />
              {i.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
