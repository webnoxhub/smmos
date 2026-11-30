import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { ActionForm } from "@/components/action-form";
import { PLATFORMS } from "@/lib/platforms";
import { deleteWorkspaceAdmin, updateWorkspaceAdmin } from "../../../actions";

export default async function EditWorkspace({ params }: { params: Promise<{ id: string }> }) {
  await requireMaster();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = createAdminClient();
  const { data: w } = await db.from("workspaces").select("id,name,slug,enabled_platforms").eq("id", id).maybeSingle();
  if (!w) notFound();
  const { data: members } = await db.from("workspace_members").select("user_id,role").eq("workspace_id", id);
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await db.from("profiles").select("id,email,full_name").in("id", ids) : { data: [] };
  const pOf = new Map((profiles ?? []).map((p) => [p.id as string, p]));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Edit workspace</h2>
        <Link href="/admin/workspaces" className="text-sm text-primary">Back</Link>
      </div>

      <Card>
        <ActionForm action={updateWorkspaceAdmin} success="Workspace saved" className="space-y-4">
          <input type="hidden" name="workspace_id" value={w.id} />
          <div><Label htmlFor="name">Name</Label><Input id="name" name="name" defaultValue={w.name} className="sm:max-w-sm" /></div>
          <div>
            <Label htmlFor="slug">Address</Label>
            <Input id="slug" name="slug" defaultValue={w.slug} maxLength={30} className="sm:max-w-sm" />
            <p className="mt-1 text-xs text-muted">Small letters, numbers and hyphens. If you change it, the old address stops working. Tell the team the new one.</p>
          </div>
          <div>
            <Label>Platforms</Label>
            <div className="grid grid-cols-2 gap-2 sm:max-w-md">
              {PLATFORMS.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-border p-2.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="checkbox" name="platforms" value={p.id} defaultChecked={w.enabled_platforms.includes(p.id)} className="accent-[var(--primary)]" />
                  {p.name}
                </label>
              ))}
            </div>
          </div>
          <Button type="submit">Save</Button>
        </ActionForm>
      </Card>

      <Card className="space-y-3">
        <h3 className="font-medium">Members ({members?.length ?? 0})</h3>
        {!members?.length ? <p className="text-sm text-muted">No members yet. Open the workspace, then Team, to invite someone.</p> : (
          <ul className="divide-y divide-border text-sm">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate">{pOf.get(m.user_id)?.full_name || pOf.get(m.user_id)?.email || m.user_id}<span className="text-muted"> · {pOf.get(m.user_id)?.email}</span></span>
                <span className="rounded-full bg-border/60 px-2.5 py-1 text-xs capitalize">{m.role}</span>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/${w.slug}/team`}><Button type="button" variant="outline" className="h-8 px-3 text-xs">Manage team and invites</Button></Link>
      </Card>

      <Card className="space-y-3 border-danger/40">
        <h3 className="font-medium text-danger">Delete workspace</h3>
        <p className="text-sm text-muted">This removes the workspace with all its posts, media records, accounts and team. It cannot be undone.</p>
        <ActionForm action={deleteWorkspaceAdmin} success="Workspace deleted" confirm="Delete this workspace for good?" className="flex flex-col gap-2 sm:flex-row">
          <input type="hidden" name="workspace_id" value={w.id} />
          <Input name="confirm" placeholder={`Type ${w.slug} to confirm`} className="sm:max-w-xs" />
          <Button type="submit" variant="danger">Delete</Button>
        </ActionForm>
      </Card>
    </div>
  );
}
