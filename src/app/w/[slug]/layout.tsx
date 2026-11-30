import Link from "next/link";
import { Suspense } from "react";
import { ChevronsUpDown, LogOut } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { Sidebar } from "@/components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { MasterBanner } from "@/components/master-banner";
import { NotificationBell } from "@/components/notification-bell";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function WorkspaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role, masterView } = await requireWorkspace(slug);
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={null}><MasterBanner /></Suspense>
      {masterView && (
        <div className="bg-warning/15 px-4 py-2 text-sm text-warning">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
            <span className="flex-1">You are viewing this workspace as master. It is read only.</span>
            <Link href="/admin/workspaces" className="font-medium underline">Back to admin</Link>
          </div>
        </div>
      )}
      <div className="flex flex-1">
        <Sidebar slug={slug} role={role}>
          <Link href="/workspaces" className="mb-4 flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-border/40">
            <span className="truncate">{workspace.name}</span>
            <ChevronsUpDown size={14} className="text-muted" />
          </Link>
        </Sidebar>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-end gap-1 border-b border-border px-4 py-2">
            <Suspense fallback={null}><NotificationBell /></Suspense>
            <Link href="/account" aria-label="My account" className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-border/50"><UserRound size={18} /></Link>
            <ThemeToggle />
            <form action={logout}><Button variant="ghost" aria-label="Log out" className="h-9 w-9 px-0"><LogOut size={18} /></Button></form>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 pt-14 sm:p-8 md:pt-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
