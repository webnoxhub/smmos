import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { ActionForm } from "@/components/action-form";
import { ExternalLink } from "lucide-react";
import { ACCOUNT_STATUS, PLATFORMS } from "@/lib/platforms";
import { accountUrl } from "@/lib/account-links";
import { deleteWorkspaceAdmin, updateWorkspaceAdmin } from "../../../actions";

export default async function EditWorkspace({ params }: { params: Promise<{ id: string }> }) {
  await requireMaster();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = createAdminClient();
  const { data: w } = await db.from("workspaces").select("id,name,slug,enabled_platforms").eq("id", id).maybeSingle();
  if (!w) notFound();
  type Acc = { id: string; platform: string; display_name: string; status: string; external_id?: string | null; username?: string | null; account_name?: string | null };
  const cols = (c: string) => db.from("social_accounts").select(c).eq("workspace_id", id).order("created_at");
  let accRes = await cols("id,platform,display_name,status,external_id,username,account_name");
  if (accRes.error) accRes = await cols("id,platform,display_name,status,external_id"); // before migration 0013
  const accounts = (accRes.data ?? []) as unknown as Acc[];
  // Older rows have only a display name. An Instagram one starts with @ and is really the username.
  const userOf = (a: Acc) => a.username ?? (a.display_name.startsWith("@") ? a.display_name : "-");
  const nameOf = (a: Acc) => a.account_name ?? (a.display_name.startsWith("@") ? "-" : a.display_name);
  const { data: members } = await db.from("workspace_members").select("user_id,role").eq("workspace_id", id);
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await db.from("profiles").select("id,email,full_name").in("id", ids) : { data: [] };
  const pOf = new Map((profiles ?? []).map((p) => [p.id as string, p]));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Edit workspace</h2>
        <Link href="/master/workspaces" className="text-sm text-primary">Back</Link>
      </div>

      <Card className="space-y-4">
        <div>
          <h3 className="font-medium">Chosen platforms and accounts</h3>
          <p className="text-sm text-muted">Every platform this workspace chose, and whether it is connected. Hover a status to see the exact state.</p>
        </div>
        {!w.enabled_platforms.length ? <p className="text-sm text-muted">No platform chosen yet.</p> : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border bg-border/30 text-xs text-muted">
                <tr><th className="px-4 py-2.5 font-medium">Platform</th><th className="px-4 py-2.5 font-medium">Username</th><th className="px-4 py-2.5 font-medium">Account name</th><th className="px-4 py-2.5 font-medium">Link</th><th className="px-4 py-2.5 text-right font-medium">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {PLATFORMS.filter((p) => w.enabled_platforms.includes(p.id)).flatMap((p) => {
                  const list = accounts.filter((a) => a.platform === p.id);
                  const rows = list.length ? list.map((a) => ({ key: a.id, user: userOf(a), name: nameOf(a), url: accountUrl(a.platform, a.external_id, a.display_name, a.username), ok: a.status === "connected", real: ACCOUNT_STATUS[a.status]?.label })) : [{ key: p.id, user: "-", name: "-", url: null as string | null, ok: false, real: "No account yet" }];
                  return rows.map((r) => (
                    <tr key={r.key}>
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-muted">{r.user}</td>
                      <td className="px-4 py-3">{r.name}</td>
                      <td className="px-4 py-3">
                        {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Open <ExternalLink size={13} /></a> : <span className="text-muted">-</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span title={r.real} className={`inline-block rounded-full px-2.5 py-1 text-xs ${r.ok ? "bg-success/15 text-success" : "bg-border/70 text-muted"}`}>{r.ok ? "Connected" : "Not connected"}</span>
                      </td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        )}
        {accounts.some((a) => !w.enabled_platforms.includes(a.platform)) && (
          <p className="text-xs text-muted">Some accounts belong to platforms that are turned off for this workspace, so they are not listed above.</p>
        )}
        <Link href={`/${w.slug}/accounts`}><Button type="button" variant="outline" className="h-8 px-3 text-xs">Open the accounts page</Button></Link>
      </Card>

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
