import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ACCOUNT_STATUS, PLATFORMS, platformName } from "@/lib/platforms";
import { addAccount, removeAccount } from "./actions";
import { metaConfigured } from "@/lib/meta";
import { linkedinConfigured } from "@/lib/linkedin";
import { ExternalLink } from "lucide-react";
import { accountUrl } from "@/lib/account-links";

const LI_ERRORS: Record<string, string> = {
  not_configured: "LinkedIn is not set up on the server yet.",
  state: "The login session expired. Try connecting again.",
  denied: "You cancelled the LinkedIn login.",
  token: "LinkedIn did not accept the login. Check LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET and the redirect link in your LinkedIn app.",
  profile: "Could not read your LinkedIn profile. Make sure Sign In with LinkedIn using OpenID Connect is added to the app.",
  platform_off: "LinkedIn is turned off for this workspace. Turn it on in Settings.",
  save: "Could not save the account. Try again.",
};

const META_ERRORS: Record<string, string> = {
  not_configured: "Meta is not set up on the server yet.",
  state: "The login session expired. Try connecting again.",
  denied: "You cancelled the Meta login.",
  token: "Meta did not accept the login. Check META_APP_ID, META_APP_SECRET and the redirect link in your Meta app.",
  pages: "Could not read your Pages. Allow the Pages permission and try again.",
  no_pages: "No Facebook Pages were shared. Choose at least one Page in the Meta login window.",
  platform_off: "Facebook and Instagram are both turned off for this workspace. Turn one on in Settings.",
};

export default async function AccountsPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ meta?: string; count?: string; meta_error?: string; li?: string; li_error?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const { workspace, role } = await requireWorkspace(slug);
  const canManage = role === "owner" || role === "admin";
  const supabase = await createClient();
  const { data: accounts } = await supabase.from("social_accounts").select("id,platform,display_name,status,connected_via,external_id").eq("workspace_id", workspace.id).order("platform").order("created_at");
  const enabled = PLATFORMS.filter((p) => workspace.enabled_platforms.includes(p.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Accounts</h1>
        <p className="text-sm text-muted">Pages and profiles for each platform. You can add several of the same platform.</p>
      </div>

      {sp.meta === "ok" && <Card className="border-success/40 text-sm text-success">Connected {sp.count} account(s) from Meta.</Card>}
      {sp.li === "ok" && <Card className="border-success/40 text-sm text-success">LinkedIn profile connected.</Card>}
      {sp.li_error && <Card className="border-danger/40 text-sm text-danger">{LI_ERRORS[sp.li_error] ?? "Could not connect LinkedIn."}</Card>}
      {sp.meta_error && <Card className="border-danger/40 text-sm text-danger">{META_ERRORS[sp.meta_error] ?? "Could not connect Meta."}</Card>}
      {canManage && (workspace.enabled_platforms.includes("facebook") || workspace.enabled_platforms.includes("instagram")) && (
        <Card className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-medium">Facebook and Instagram</h2>
            <p className="text-sm text-muted">Connect with Meta to publish automatically. Instagram must be a Business or Creator account linked to a Facebook Page.</p>
          </div>
          {metaConfigured()
            ? <a href={`/api/oauth/meta/start?slug=${slug}`}><Button type="button">Connect with Meta</Button></a>
            : <span className="text-xs text-muted">Meta is not set up on the server yet.</span>}
        </Card>
      )}
      {canManage && workspace.enabled_platforms.includes("linkedin") && (
        <Card className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-medium">LinkedIn</h2>
            <p className="text-sm text-muted">Connect your LinkedIn profile to publish automatically. Posts go to the profile of the person who logs in. The login lasts 60 days, then you connect again.</p>
          </div>
          {linkedinConfigured()
            ? <a href={`/api/oauth/linkedin/start?slug=${slug}`}><Button type="button">Connect with LinkedIn</Button></a>
            : <span className="text-xs text-muted">LinkedIn is not set up on the server yet.</span>}
        </Card>
      )}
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
                <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                  <span>{platformName(a.platform)}</span>
                  {(() => {
                    const url = accountUrl(a.platform, a.external_id, a.display_name);
                    return url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Open profile <ExternalLink size={12} /></a> : null;
                  })()}
                </div>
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
