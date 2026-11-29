import Link from "next/link";
import { Suspense } from "react";
import { Briefcase, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { MasterBanner } from "@/components/master-banner";
import { NotificationBell } from "@/components/notification-bell";
import { UserRound } from "lucide-react";
import { CreateWorkspaceForm } from "@/components/create-workspace-form";

export default async function WorkspacesPage() {
  const profile = await getProfile();
  const supabase = await createClient();
  const { data: members, error: listError } = await supabase
    .from("workspace_members").select("role, workspaces(id,name,slug)")
    .eq("user_id", profile.id);
  const list = (members ?? []).map((m) => ({ role: m.role, ws: m.workspaces as unknown as { id: string; name: string; slug: string } })).filter((x) => x.ws);

  return (
    <>
      <Suspense fallback={null}><MasterBanner /></Suspense>
      <main className="mx-auto w-full max-w-4xl flex-1 p-4 sm:p-8">
        <header className="mb-8 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Your workspaces</h1>
            <p className="text-sm text-muted">{profile.email}</p>
          </div>
          <div className="flex items-center gap-1">
            {profile.is_master && <Link href="/admin"><Button variant="outline">Security</Button></Link>}
            <Suspense fallback={null}><NotificationBell /></Suspense>
            <Link href="/account" aria-label="My account" className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-border/50"><UserRound size={18} /></Link>
            <ThemeToggle />
            <form action={logout}><Button variant="ghost" aria-label="Log out" className="h-9 w-9 px-0"><LogOut size={18} /></Button></form>
          </div>
        </header>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {listError && <Card className="text-sm text-danger">Could not load workspaces: {listError.message}</Card>}
            {!listError && list.length === 0 && <Card className="text-sm text-muted">No workspace yet. Create your first one.</Card>}
            {list.map(({ ws, role }) => (
              <Link key={ws.id} href={`/w/${ws.slug}`} className="block">
                <Card className="flex items-center gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Briefcase size={18} /></span>
                  <div className="flex-1">
                    <div className="font-medium">{ws.name}</div>
                    <div className="text-xs capitalize text-muted">{role}</div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <Card>
            <h2 className="mb-4 font-semibold">Create workspace</h2>
            <CreateWorkspaceForm />
          </Card>
        </div>
      </main>
    </>
  );
}
