"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ImageIcon, Plus, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { cn, gmtLabel } from "@/lib/utils";
import { PLATFORMS, platformName } from "@/lib/platforms";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { PlatformIcon } from "@/components/platform-icon";
import { MediaUpload } from "@/components/media-upload";
import { saveContent, type VariantInput } from "@/app/[slug]/(planner)/content/actions";

type Media = { id: string; name: string; mime: string; url: string | null };
type Account = { id: string; platform: string; display_name: string; status: string };
type Props = {
  slug: string;
  workspaceId: string;
  media: Media[];
  accounts: Account[];
  campaigns?: { id: string; name: string }[];
  timezone?: string;
  defaultWhen?: string;
  initial?: { id: string; title: string; scheduled_local: string; needs_approval: boolean; campaign_id?: string | null; review_note?: string | null; variants: VariantInput[] };
};

const textarea = "w-full rounded-xl border border-border bg-card p-3.5 text-[15px] leading-relaxed outline-none placeholder:text-muted focus:ring-2 focus:ring-primary/40";

export function Composer({ slug, workspaceId, media, accounts, campaigns = [], timezone = "UTC", defaultWhen = "", initial }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const first = initial?.variants[0];

  // which accounts get the post. With a single account it is chosen for you.
  const [picked, setPicked] = useState<Set<string>>(() => {
    const fromPost = new Set((initial?.variants ?? []).flatMap((v) => v.account_ids ?? []));
    if (fromPost.size) return fromPost;
    return accounts.length === 1 ? new Set([accounts[0].id]) : new Set();
  });
  const [text, setText] = useState(first?.caption ?? "");
  const [tags, setTags] = useState(first?.hashtags ?? "");
  const [mediaIds, setMediaIds] = useState<string[]>(first?.media_ids ?? []);
  const [custom, setCustom] = useState<Record<string, string>>(() =>
    Object.fromEntries((initial?.variants ?? []).filter((v) => v.caption !== (first?.caption ?? "")).map((v) => [v.platform, v.caption])),
  );
  const [customOn, setCustomOn] = useState(Object.keys(custom).length > 0);
  const [later, setLater] = useState(!!initial?.scheduled_local || !!defaultWhen);
  const [when, setWhen] = useState(initial?.scheduled_local ?? defaultWhen);
  const [needs, setNeeds] = useState(initial?.needs_approval ?? false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [campaign, setCampaign] = useState(initial?.campaign_id ?? "");
  const [previewOf, setPreviewOf] = useState("");

  const selected = accounts.filter((a) => picked.has(a.id));
  const platforms = useMemo(() => PLATFORMS.filter((p) => selected.some((a) => a.platform === p.id)), [selected]);
  const strictest = platforms.length ? platforms.reduce((a, b) => (a.max <= b.max ? a : b)) : null;
  const limit = strictest?.max ?? 3000;
  const textFor = (pl: string) => (customOn && custom[pl] !== undefined ? custom[pl] : text);
  const shown = platforms.find((p) => p.id === previewOf)?.id ?? platforms[0]?.id ?? "";
  const previewAccount = selected.find((a) => a.platform === shown);
  const firstMedia = media.find((m) => m.id === mediaIds[0]);

  if (!accounts.length) {
    return (
      <Card className="mx-auto max-w-lg space-y-4 py-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Plus size={26} /></span>
        <div>
          <h2 className="text-lg font-semibold">Connect an account first</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">To create a post, add at least one social account. It takes one click for Facebook, Instagram and LinkedIn.</p>
        </div>
        <Link href={`/${slug}/accounts`}><Button type="button">Go to Connections</Button></Link>
      </Card>
    );
  }

  function toggle(id: string) {
    const n = new Set(picked);
    if (n.has(id)) n.delete(id); else n.add(id);
    setPicked(n);
  }

  function submit(intent: "draft" | "submit" | "now") {
    const variants: VariantInput[] = platforms.map((p) => ({
      platform: p.id, caption: textFor(p.id), hashtags: tags, media_ids: mediaIds,
      account_ids: selected.filter((a) => a.platform === p.id).map((a) => a.id),
    }));
    if (intent === "draft" && !variants.length) {
      // a draft can be saved before choosing accounts
      variants.push({ platform: accounts[0].platform, caption: text, hashtags: tags, media_ids: mediaIds, account_ids: [] });
    }
    start(async () => {
      const res = await saveContent(slug, {
        id: initial?.id, title, scheduled_local: later ? when : "", needs_approval: needs, campaign_id: campaign || null, variants, intent,
      });
      if (res?.error) toast.error(res.error);
    });
  }

  const ready = needs ? "Send for approval" : later ? "Schedule" : "Post now";
  const readyIntent: "submit" | "now" = needs || later ? "submit" : "now";

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-3">
        {initial?.review_note && <p className="rounded-xl bg-warning/10 p-3 text-sm text-warning">Changes needed: {initial.review_note}</p>}

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Post to</h2>
            <Link href={`/${slug}/accounts`} className="text-xs text-primary hover:underline">Add account</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {accounts.map((a) => {
              const on = picked.has(a.id);
              const live = a.status === "connected";
              return (
                <button key={a.id} type="button" onClick={() => toggle(a.id)} aria-pressed={on}
                  className={cn("flex items-center gap-2 rounded-xl border py-1.5 pl-1.5 pr-3 text-sm transition", on ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:border-primary/40", !live && "border-dashed")}>
                  <span className="relative"><PlatformIcon platform={a.platform} size={28} />{on && <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-white ring-2 ring-card"><Check size={10} strokeWidth={3.5} /></span>}</span>
                  <span className="max-w-[11rem] truncate">{a.display_name}</span>
                  {!live && <span className="text-[10px] uppercase tracking-wide text-muted">by hand</span>}
                </button>
              );
            })}
          </div>
          {!picked.size && <p className="text-xs text-muted">Tap the accounts that should get this post.</p>}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Write your post</h2>
            <Link href={`/${slug}/ai`} target="_blank" className="inline-flex items-center gap-1 text-xs text-primary hover:underline"><Sparkles size={13} /> Need ideas? Ask AI</Link>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder="What do you want to share?" className={textarea} />
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">{strictest ? `Limit set by ${strictest.name}` : "Choose an account to see the limit"}</span>
            <span className={cn(text.length > limit ? "font-medium text-danger" : "text-muted")}>{text.length} / {limit}</span>
          </div>
          <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="#hashtags, separated by spaces" />

          {platforms.length > 1 && (
            <label className="flex cursor-pointer items-center gap-2 pt-1 text-sm">
              <input type="checkbox" checked={customOn} onChange={(e) => setCustomOn(e.target.checked)} className="accent-[var(--primary)]" />
              Write a different text for each network
            </label>
          )}
          {customOn && platforms.map((p) => (
            <div key={p.id} className="space-y-1.5 rounded-xl border border-border p-3">
              <div className="flex items-center justify-between text-sm font-medium"><span className="flex items-center gap-2"><PlatformIcon platform={p.id} size={22} />{p.name}</span><span className={cn("text-xs font-normal", textFor(p.id).length > p.max ? "text-danger" : "text-muted")}>{textFor(p.id).length} / {p.max}</span></div>
              <textarea rows={4} value={textFor(p.id)} onChange={(e) => setCustom({ ...custom, [p.id]: e.target.value })} className={cn(textarea, "p-3 text-sm")} />
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Image or video</h2>
            <MediaUpload slug={slug} workspaceId={workspaceId} />
          </div>
          {!media.length ? <p className="text-sm text-muted">No files yet. Press Upload to add one.</p> : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {media.map((m) => {
                const idx = mediaIds.indexOf(m.id);
                return (
                  <button key={m.id} type="button" title={m.name} onClick={() => setMediaIds(idx >= 0 ? mediaIds.filter((i) => i !== m.id) : [...mediaIds, m.id])}
                    className={cn("relative aspect-square overflow-hidden rounded-xl border-2 bg-border/40 text-[10px]", idx >= 0 ? "border-primary" : "border-transparent")}>
                    {m.mime.startsWith("image/") && m.url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                      : <span className="flex h-full items-center justify-center p-1 text-muted">{m.name}</span>}
                    {idx >= 0 && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">{idx + 1}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="font-semibold">When</h2>
          <div className="inline-flex rounded-xl bg-border/50 p-1 text-sm">
            <button type="button" onClick={() => setLater(false)} className={cn("rounded-lg px-4 py-1.5 transition", !later ? "bg-card font-medium shadow-sm" : "text-muted")}>Now</button>
            <button type="button" onClick={() => setLater(true)} className={cn("rounded-lg px-4 py-1.5 transition", later ? "bg-card font-medium shadow-sm" : "text-muted")}>Pick a time</button>
          </div>
          {later && (
            <div className="space-y-1.5">
              <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="sm:max-w-xs" />
              <p className="text-xs text-muted">{timezone} ({gmtLabel(timezone)})</p>
            </div>
          )}
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={needs} onChange={(e) => setNeeds(e.target.checked)} className="accent-[var(--primary)]" />
            Ask for approval before it goes out
          </label>
          <details className="text-sm">
            <summary className="cursor-pointer text-muted hover:text-foreground">More options</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div><Label htmlFor="ptitle">Name (only you see it)</Label><Input id="ptitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Taken from your text if empty" /></div>
              {!!campaigns.length && (
                <div>
                  <Label htmlFor="pcamp">Campaign</Label>
                  <select id="pcamp" value={campaign} onChange={(e) => setCampaign(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-card px-2 text-sm">
                    <option value="">None</option>
                    {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
            </div>
          </details>
        </Card>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => submit(readyIntent)} disabled={pending} className="h-11 px-6"><Send size={16} /> {ready}</Button>
          <Button variant="outline" onClick={() => submit("draft")} disabled={pending} className="h-11">Save draft</Button>
          <Button variant="ghost" onClick={() => router.back()} disabled={pending} className="h-11">Cancel</Button>
        </div>
      </div>

      <aside className="lg:col-span-2">
        <div className="space-y-3 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Preview</h2>
            <div className="flex gap-1.5">
              {platforms.map((p) => (
                <button key={p.id} type="button" onClick={() => setPreviewOf(p.id)} aria-label={`Preview for ${p.name}`} className={cn("rounded-xl p-0.5 transition", shown === p.id ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : "opacity-60 hover:opacity-100")}>
                  <PlatformIcon platform={p.id} size={28} />
                </button>
              ))}
            </div>
          </div>
          <Card className="overflow-hidden p-0">
            {!platforms.length ? (
              <div className="flex flex-col items-center gap-2 px-6 py-14 text-center text-sm text-muted"><ImageIcon size={26} />Pick an account and your post preview shows here.</div>
            ) : (
              <>
                <div className="flex items-center gap-3 p-4">
                  <PlatformIcon platform={shown} size={40} className="rounded-full" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{previewAccount?.display_name ?? platformName(shown)}</div>
                    <div className="text-xs text-muted">{later && when ? when.replace("T", " ") : "Just now"} · {platformName(shown)}</div>
                  </div>
                </div>
                <div className="space-y-2 px-4 pb-4">
                  {textFor(shown).trim() ? <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{textFor(shown)}</p> : <p className="text-sm text-muted">Your text appears here.</p>}
                  {tags.trim() && <p className="break-words text-sm text-primary">{tags}</p>}
                </div>
                {firstMedia?.mime.startsWith("image/") && firstMedia.url
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={firstMedia.url} alt="" className="max-h-80 w-full object-cover" />
                  : firstMedia ? <div className="flex h-40 items-center justify-center bg-border/40 text-sm text-muted">{firstMedia.name}</div> : null}
                {mediaIds.length > 1 && <div className="px-4 py-2 text-xs text-muted">+{mediaIds.length - 1} more</div>}
              </>
            )}
          </Card>
          {platforms.some((p) => textFor(p.id).length > p.max) && <p className="flex items-center gap-1.5 text-xs text-danger"><X size={13} /> The text is too long for {platforms.filter((p) => textFor(p.id).length > p.max).map((p) => p.name).join(", ")}.</p>}
        </div>
      </aside>
    </div>
  );
}
