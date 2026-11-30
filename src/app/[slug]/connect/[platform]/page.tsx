import Link from "next/link";
import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { metaConfigured } from "@/lib/meta";
import { linkedinConfigured } from "@/lib/linkedin";
import { PLATFORMS } from "@/lib/platforms";

const META_STEPS = [
  "Open the Accounts page of this workspace. Only an owner or admin can connect accounts.",
  "Click Connect with Meta. A Meta window opens.",
  "Log in to Facebook with the account that manages your Page.",
  "Choose Opt in to current Pages only, then tick only the Pages that belong to this business.",
  "On the Businesses screen, choose the business that owns those Pages.",
  "Allow the permissions Meta shows. These let Webnox Social post for you.",
  "You come back to the Accounts page. Your Page, and the Instagram account linked to it, show as Connected.",
];

export default async function ConnectGuide({ params }: { params: Promise<{ slug: string; platform: string }> }) {
  const { slug, platform } = await params;
  const p = PLATFORMS.find((x) => x.id === platform);
  if (!p) notFound();
  const { role } = await requireWorkspace(slug);
  const canConnect = role === "owner" || role === "admin";
  const isMeta = platform === "facebook" || platform === "instagram";
  const isLinkedin = platform === "linkedin";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">How to connect {p.name}</h1>
        <p className="text-sm text-muted">Follow these steps once. After that, posts for {p.name} can be published automatically.</p>
      </div>

      {isLinkedin ? (
        <>
          <Card className="space-y-3">
            <h2 className="font-medium">Before you start</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
              <li>You need a LinkedIn account. Posts go to the personal profile of the person who logs in.</li>
              <li>Posting on a Company Page needs a separate approval from LinkedIn and is not available yet.</li>
              <li>The LinkedIn login lasts 60 days. After that the account shows Reconnect required, and you connect again.</li>
            </ul>
          </Card>
          <Card className="space-y-3">
            <h2 className="font-medium">Steps</h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              <li>Open the Accounts page of this workspace. Only an owner or admin can connect accounts.</li>
              <li>Click Connect with LinkedIn. A LinkedIn window opens.</li>
              <li>Log in to LinkedIn and press Allow.</li>
              <li>You come back to the Accounts page. Your profile shows as Connected.</li>
            </ol>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {canConnect && linkedinConfigured() && <a href={`/api/oauth/linkedin/start?slug=${slug}`}><Button type="button">Connect now</Button></a>}
              <Link href={`/${slug}/accounts`}><Button type="button" variant="outline">Open Accounts</Button></Link>
            </div>
            {!canConnect && <p className="text-xs text-muted">Only an owner or admin can connect. Ask them to follow these steps.</p>}
          </Card>
          <Card className="space-y-3">
            <h2 className="font-medium">If something goes wrong</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
              <li><span className="font-medium text-foreground">Status says Reconnect required.</span> The 60 day login ended. Click Connect with LinkedIn again.</li>
              <li><span className="font-medium text-foreground">Video posts.</span> Videos are not published automatically yet. They show as Manual Publishing Required.</li>
            </ul>
          </Card>
        </>
      ) : isMeta ? (
        <>
          <Card className="space-y-3">
            <h2 className="font-medium">Before you start</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
              <li>You need a Facebook Page that you manage.</li>
              <li>For Instagram, the account must be a Business or Creator account, and it must be linked to that Facebook Page. In the Instagram app: Settings, Account type, switch to Professional, then link the Page.</li>
              <li>One Meta login connects both the Page and its linked Instagram account.</li>
            </ul>
          </Card>
          <Card className="space-y-3">
            <h2 className="font-medium">Steps</h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              {META_STEPS.map((t) => <li key={t}>{t}</li>)}
            </ol>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {canConnect && metaConfigured() && <a href={`/api/oauth/meta/start?slug=${slug}`}><Button type="button">Connect now</Button></a>}
              <Link href={`/${slug}/accounts`}><Button type="button" variant="outline">Open Accounts</Button></Link>
            </div>
            {!canConnect && <p className="text-xs text-muted">Only an owner or admin can connect. Ask them to follow these steps.</p>}
          </Card>
          <Card className="space-y-3">
            <h2 className="font-medium">If something goes wrong</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
              <li><span className="font-medium text-foreground">Instagram is missing.</span> Check that it is a Business or Creator account linked to the Page you selected, then connect again.</li>
              <li><span className="font-medium text-foreground">Your Page is not listed.</span> You must be an admin of the Page. Connect again and tick the Page.</li>
              <li><span className="font-medium text-foreground">Status says Reconnect required.</span> The login expired or was removed. Click Connect with Meta again.</li>
              <li><span className="font-medium text-foreground">Only works for you.</span> The Meta app is in development mode, so it works for the app owner and people given a role in the app.</li>
            </ul>
          </Card>
        </>
      ) : (
        <>
          <Card className="space-y-3">
            <h2 className="font-medium">Not available yet</h2>
            <p className="text-sm text-muted">Automatic connection for {p.name} is not ready. Each platform needs its own approved developer app and secure login, and {p.name} is added after Facebook and Instagram.</p>
          </Card>
          <Card className="space-y-3">
            <h2 className="font-medium">What you can do now</h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              <li>Open the Accounts page and add your {p.name} account by name, under Add an account.</li>
              <li>Write your post in the composer. Under Post to, choose that account.</li>
              <li>When the time comes, the post shows as Manual Publishing Required on the Publishing page. Copy the caption, post it on {p.name} yourself, then press I posted it.</li>
            </ol>
            <Link href={`/${slug}/accounts`}><Button type="button" variant="outline">Open Accounts</Button></Link>
          </Card>
        </>
      )}
    </div>
  );
}
