import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ACCOUNT_STATUS, PLATFORMS, platformName } from "@/lib/platforms";
import { addAccount, removeAccount } from "./actions";

export default async function AccountsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role } = await requireWorkspace(slug);
  const canManage = role === "owner" || role === "admin";
  const supabase = await createClient();
  const { data: accounts } = await supabase.from("social_accounts").select("id,platform,display_name,status,connected_via").eq("workspace_id", workspace.id).order("platform").order("created_at");
  const enabled = PLATFORMS.filter((p) => workspace.enabled_platforms.includes(p.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Accounts</h1>
        <p className="text-sm text-muted">Pages and profiles for each platform. You can add several of the same platform.</p>
      </div>

      {!!accounts?.length && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Object.entries(ACCOUNT_STATUS).map(([k, v]) => {
            const n = accounts.filter((a) => a.status === k).length;
            return (
              <Card key={k} className="p-4">
                <div className="text-2xl font-semibold">{n}</div>
                <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${v.cls}`}>{v.label}</span>
              </Card>
            );
          })}
        </div>
      )}
      {accounts?.some((a) => a.status === "reconnect_required") && (
        <Card className="border-danger/40 text-sm text-danger">Some accounts need to be reconnected before they can publish.</Card>
      )}

      {canManage && (
        <Card>
          <h2 className="mb-3 font-medium">Add an account</h2>
          {!enabled.length ? <p className="text-sm text-muted">No platform is enabled for this workspace.</p> : (
            <ActionForm action={addAccount.bind(null, slug)} success="Account added" className="flex flex-col gap-2 sm:flex-row">
              <select name="platform" className="h-10 rounded-xl border border-border bg-card px-2 text-sm">
                {enabled.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <Input name="name" placeholder="Page or profile name" required className="sm:max-w-xs" />
              <Button type="submit">Add</Button>
            </ActionForm>
          )}
          <p className="mt-2 text-xs text-muted">
            Accounts added here are marked Not approved. Posts for them are not sent by the app. They show as Manual Publishing Required, and you post them yourself.
            Automatic publishing needs a secure login with each platform, which is added platform by platform.
          </p>
        </Card>
      )}

      {!accounts?.length ? <Card className="py-10 text-center text-sm text-muted">No accounts yet.</Card> : (
        <Card className="divide-y divide-border p-0">
          {accounts.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{a.display_name}</div>
                <div className="text-xs text-muted">{platformName(a.platform)}</div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs ${ACCOUNT_STATUS[a.status]?.cls}`}>{ACCOUNT_STATUS[a.status]?.label}</span>
              {canManage && (
                <ActionForm action={removeAccount.bind(null, slug)} success="Account removed" confirm="Remove this account?">
                  <input type="hidden" name="id" value={a.id} />
                  <Button variant="ghost" className="h-8 px-3 text-xs text-danger">Remove</Button>
                </ActionForm>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
