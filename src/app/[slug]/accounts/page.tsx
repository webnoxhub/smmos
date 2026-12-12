import { ExternalLink } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/action-form";
import { AddAccountInline } from "@/components/add-account-inline";
import { PlatformIcon } from "@/components/platform-icon";
import { PLATFORMS } from "@/lib/platforms";
import { accountUrl } from "@/lib/account-links";
import { metaConfigured } from "@/lib/meta";
import { linkedinConfigured } from "@/lib/linkedin";
import { removeAccount } from "./actions";

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  "meta:ok": { ok: true, text: "Connected. Your accounts are ready to use." },
  "li:ok": { ok: true, text: "LinkedIn profile connected." },
  not_configured: { ok: false, text: "This connection is not set up on the server yet." },
  state: { ok: false, text: "The login session expired. Please try again." },
  denied: { ok: false, text: "The login was cancelled." },
  token: { ok: false, text: "The platform did not accept the login. Check the app keys and the redirect link." },
  pages: { ok: false, text: "Could not read your Pages. Allow the Pages permission and try again." },
  no_pages: { ok: false, text: "No Pages were shared. Choose at least one Page in the login window." },
  profile: { ok: false, text: "Could not read your profile from LinkedIn." },
  save: { ok: false, text: "Could not save the account. Try again." },
};

export default async function ConnectionsPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ meta?: string; li?: string; meta_error?: string; li_error?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const { workspace, role } = await requireWorkspace(slug);
  const canManage = role === "owner" || role === "admin";
  const supabase = await createClient();
  const { data } = await supabase.from("social_accounts").select("id,platform,display_name,status,connected_via,external_id").eq("workspace_id", workspace.id).order("created_at");
  const accounts = data ?? [];

  const metaOn = metaConfigured();
  const liOn = linkedinConfigured();
  const connectUrl = (p: string) =>
    p === "facebook" || p === "instagram" ? (metaOn ? `/api/oauth/meta/start?slug=${slug}` : null)
    : p === "linkedin" ? (liOn ? `/api/oauth/linkedin/start?slug=${slug}` : null) : null;
  const oauthPlatform = (p: string) => ["facebook", "instagram", "linkedin"].includes(p);

  const flash = sp.meta === "ok" ? MESSAGES["meta:ok"] : sp.li === "ok" ? MESSAGES["li:ok"] : MESSAGES[sp.meta_error ?? sp.li_error ?? ""];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Connections</h1>
        <p className="text-sm text-muted">Connect your social accounts. After that you can post to them from one place.</p>
      </div>

      {flash && <Card className={`text-sm ${flash.ok ? "border-success/40 text-success" : "border-danger/40 text-danger"}`}>{flash.text}</Card>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLATFORMS.map((p) => {
          const list = accounts.filter((a) => a.platform === p.id);
          const url = connectUrl(p.id);
          const anyConnected = list.some((a) => a.status === "connected");
          return (
            <Card key={p.id} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <PlatformIcon platform={p.id} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-muted">{list.length ? `${list.length} account${list.length > 1 ? "s" : ""}` : "Not connected"}</div>
                </div>
                {anyConnected && <span className="rounded-full bg-success/15 px-2.5 py-1 text-xs font-medium text-success">Connected</span>}
              </div>

              {!!list.length && (
                <ul className="space-y-2">
                  {list.map((a) => {
                    const ok = a.status === "connected";
                    const link = accountUrl(a.platform, a.external_id, a.display_name);
                    return (
                      <li key={a.id} className="flex items-center gap-2.5 rounded-xl bg-border/30 px-3 py-2 text-sm">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${ok ? "bg-success" : a.status === "reconnect_required" ? "bg-danger" : "bg-muted"}`} />
                        <span className="min-w-0 flex-1 truncate">
                          {a.display_name}
                          {!ok && <span className="block text-xs text-muted">{a.status === "reconnect_required" ? "Login ended, connect again" : "You post this one by hand"}</span>}
                        </span>
                        {link && <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Open profile" className="text-muted hover:text-primary"><ExternalLink size={14} /></a>}
                        {canManage && (
                          <ActionForm action={removeAccount.bind(null, slug)} success="Account removed" confirm={`Remove ${a.display_name}?`}>
                            <input type="hidden" name="id" value={a.id} />
                            <button className="text-xs text-muted hover:text-danger">Remove</button>
                          </ActionForm>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {canManage && (
                <div className="mt-auto space-y-2">
                  {oauthPlatform(p.id) ? (
                    url ? (
                      <a href={url} className="block"><Button type="button" className="w-full">{list.length ? `Connect another` : `Connect ${p.name}`}</Button></a>
                    ) : (
                      <Button type="button" disabled className="w-full">Coming soon</Button>
                    )
                  ) : null}
                  {!oauthPlatform(p.id) && <p className="text-xs text-muted">Direct connection is coming soon. Add the account by name and post by hand for now.</p>}
                  {(!oauthPlatform(p.id) || !url) && <AddAccountInline slug={slug} platform={p.id} label={oauthPlatform(p.id) ? "Add by name instead" : `Add ${p.name} account`} />}
                  {p.id === "facebook" && url && <p className="text-xs text-muted">Also connects the Instagram account linked to your Page.</p>}
                </div>
              )}
              {!canManage && !list.length && <p className="mt-auto text-xs text-muted">Ask an owner or admin to connect this.</p>}
            </Card>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        Need help? <a href={`/${slug}/connect/facebook`} className="text-primary hover:underline">How to connect Facebook and Instagram</a> · <a href={`/${slug}/connect/linkedin`} className="text-primary hover:underline">LinkedIn</a>
      </p>
    </div>
  );
}
