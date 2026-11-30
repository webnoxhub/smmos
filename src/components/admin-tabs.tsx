"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Security" },
  { href: "/admin/workspaces", label: "Workspaces" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/requests", label: "Requests" },
];

export function AdminTabs() {
  const path = usePathname();
  return (
    <div className="flex flex-wrap gap-1.5">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
        return <Link key={t.href} href={t.href} className={cn("rounded-xl px-3 py-1.5 text-sm", active ? "bg-primary text-primary-fg" : "bg-border/50 hover:bg-border")}>{t.label}</Link>;
      })}
    </div>
  );
}
