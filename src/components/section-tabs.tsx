"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type Tab = { label: string; href: string; match?: string[] };

// Tabs at the top of a section. They hide while writing a post, so the editor has the whole page.
export function SectionTabs({ tabs, hideOn = [] }: { tabs: Tab[]; hideOn?: RegExp[] }) {
  const path = usePathname();
  if (hideOn.some((r) => r.test(path))) return null;
  return (
    <div className="-mx-1 mb-6 flex gap-1 overflow-x-auto border-b border-border px-1">
      {tabs.map((t) => {
        const on = (t.match ?? [t.href]).some((m) => path === m || path.startsWith(m + "/"));
        return (
          <Link key={t.href} href={t.href} className={cn("relative shrink-0 px-3.5 py-2.5 text-sm font-medium transition", on ? "text-primary" : "text-muted hover:text-foreground")}>
            {t.label}
            {on && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
          </Link>
        );
      })}
    </div>
  );
}
