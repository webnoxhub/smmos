import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { getProfile, requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import { UserMenu } from "@/components/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { MasterBanner } from "@/components/master-banner";
import { NotificationBell } from "@/components/notification-bell";
import { Button } from "@/components/ui/button";

export default async function WorkspaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role, masterView } = await requireWorkspace(slug);
  const profile = await getProfile();
  const supabase = await createClient();
  // For the switcher: the master sees every workspace, everyone else only their own.
  const list = profile.is_master
    ? ((await supabase.from("workspaces").select("name,slug").order("created_at")).data ?? [])
    : ((await supabase.from("workspace_members").select("workspaces(name,slug)").eq("user_id", profile.id)).data ?? []).map((m) => m.workspaces as unknown as { name: string; slug: string }).filter(Boolean);
  const canCreate = ["owner", "admin", "editor"].includes(role);

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pl-[84px]">
      <AppNav slug={slug} role={role} />
      <Suspense fallback={null}><MasterBanner /></Suspense>
      {masterView && (
        <div className="bg-warning/15 px-4 py-2 text-sm text-warning">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
            <span className="flex-1">You are in this workspace as master, with full rights.</span>
            <Link href="/master" className="font-medium underline">Back to master</Link>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <WorkspaceSwitcher current={{ name: workspace.name, slug: workspace.slug }} all={list} isMaster={profile.is_master} />
          <div className="flex items-center gap-1.5">
            {canCreate && (
              <Link href={`/${slug}/content/new`}>
                <Button type="button" className="h-10 gap-1.5 rounded-xl px-4 shadow-md shadow-primary/20"><Plus size={17} strokeWidth={2.6} /><span className="hidden sm:inline">Create post</span><span className="sm:hidden">Post</span></Button>
              </Link>
            )}
            <Suspense fallback={null}><NotificationBell /></Suspense>
            <ThemeToggle />
            <UserMenu email={profile.email} name={profile.full_name ?? ""} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl p-4 sm:p-8">{children}</main>
    </div>
  );
}
