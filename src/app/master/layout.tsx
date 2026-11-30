import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { requireMaster } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { MasterTabs } from "@/components/master-tabs";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { Button } from "@/components/ui/button";

export default async function MasterLayout({ children }: { children: React.ReactNode }) {
  const master = await requireMaster();
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 p-4 sm:p-8">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/master" aria-label="Master home"><Logo /></Link>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">Master</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="hidden text-sm text-muted sm:block">{master.email}</span>
          <Suspense fallback={null}><NotificationBell /></Suspense>
          <ThemeToggle />
          <form action={logout}><Button variant="ghost" aria-label="Log out" className="h-9 w-9 px-0"><LogOut size={18} /></Button></form>
        </div>
      </header>
      <MasterTabs />
      {children}
    </main>
  );
}
