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
  // The master sees every workspace. Everyone else sees only the ones they belong to.
  let list: { role: string; ws: { id: string; name: string; slug: string } }[] = [];
  let listError: { message: string } | null = null;
  if (profile.is_master) {
    const { data, error } = await supabase.from("workspaces").select("id,name,slug").order("created_at", { ascending: false });
    list = (data ?? []).map((w) => ({ role: "master", ws: w }));
    listError = error;
  } else {
    const { data, error } = await supabase.from("workspace_members").select("role, workspaces(id,name,slug)").eq("user_id", profile.id);
    list = (data ?? []).map((m) => ({ role: m.role, ws: m.workspaces as unknown as { id: string; name: string; slug: string } })).filter((x) => x.ws);
    listError = error;
  }

  return (
    <>
      <Suspense fallback={null}><MasterBanner /></Suspense>
      <main className="mx-auto w-full max-w-4xl flex-1 p-4 sm:p-8">
        <header className="mb-8 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">{profile.is_master ? "All workspaces" : "Your workspaces"}</h1>
            <p className="text-sm text-muted">{profile.email}</p>
          </div>
          <div className="flex items-center gap-1">
            {profile.is_master && <Link href="/admin"><Button variant="outline">Master</Button></Link>}
            <Suspense fallback={null}><NotificationBell /></Suspense>
            <Link href="/account" aria-label="My account" className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-border/50"><UserRound size={18} /></Link>
            <ThemeToggle />
            <form action={logout}><Button variant="ghost" aria-label="Log out" className="h-9 w-9 px-0"><LogOut size={18} /></Button></form>
          </div>
        </header>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {listError && <Card className="text-sm text-danger">Could not load workspaces: {listError.message}</Card>}
            {!listError && list.length === 0 && <Card className="text-sm text-muted">{profile.is_master ? "No workspace yet. Create the first one." : "You are not part of a workspace yet. Ask your admin for an invite link."}</Card>}
            {list.map(({ ws, role }) => (
              <Link key={ws.id} href={`/${ws.slug}`} className="block">
                <Card className="flex items-center gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Briefcase size={18} /></span>
                  <div className="flex-1">
                    <div className="font-medium">{ws.name}</div>
                    <div className="text-xs text-muted"><span className="capitalize">{role}</span> · /{ws.slug}</div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          {profile.is_master && (
            <Card>
              <h2 className="mb-4 font-semibold">Create workspace</h2>
              <CreateWorkspaceForm />
            </Card>
          )}
        </div>
      </main>
    </>
  );
}
