"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/master", label: "Home" },
  { href: "/master/workspaces", label: "Workspaces" },
  { href: "/master/create", label: "Create" },
  { href: "/master/users", label: "Users" },
  { href: "/master/requests", label: "Requests" },
  { href: "/master/security", label: "Security" },
];

export function MasterTabs() {
  const path = usePathname();
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {TABS.map((t) => {
        const active = t.href === "/master" ? path === "/master" : path.startsWith(t.href);
        return <Link key={t.href} href={t.href} className={cn("shrink-0 rounded-xl px-3.5 py-1.5 text-sm transition", active ? "bg-primary text-primary-fg" : "bg-border/50 hover:bg-border")}>{t.label}</Link>;
      })}
    </div>
  );
}
