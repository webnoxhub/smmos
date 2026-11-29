"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { cn, gmtLabel } from "@/lib/utils";
import { PLATFORMS } from "@/lib/platforms";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { saveContent, type VariantInput } from "@/app/w/[slug]/content/actions";

type Media = { id: string; name: string; mime: string; url: string | null };
type Account = { id: string; platform: string; display_name: string; status: string };
type Props = {
  slug: string;
  accounts?: Account[];
  campaigns?: { id: string; name: string }[];
  timezone?: string;
  defaultWhen?: string;
  enabled: string[];
  media: Media[];
  initial?: { id: string; campaign_id?: string | null; title: string; scheduled_local: string; needs_approval: boolean; variants: VariantInput[]; review_note?: string | null };
};

export function Composer({ slug, enabled, media, accounts = [], campaigns = [], timezone = "UTC", defaultWhen = "", initial }: Props) {
  const platforms = PLATFORMS.filter((p) => enabled.includes(p.id));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [when, setWhen] = useState(initial?.scheduled_local ?? defaultWhen);
  const [campaign, setCampaign] = useState(initial?.campaign_id ?? "");
  const [needs, setNeeds] = useState(initial?.needs_approval ?? false);
  const [vars, setVars] = useState<Record<string, VariantInput>>(() =>
    Object.fromEntries(platforms.map((p) => [p.id, initial?.variants.find((v) => v.platform === p.id) ?? { platform: p.id, caption: "", hashtags: "", media_ids: [], account_ids: [] }])),
  );
  const [active, setActive] = useState(platforms[0]?.id ?? "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  if (!platforms.length) {
    return <Card className="text-sm text-muted">No platform is enabled for this workspace yet.</Card>;
  }
  const v = vars[active];
  const max = PLATFORMS.find((p) => p.id === active)!.max;
  const set = (patch: Partial<VariantInput>) => setVars({ ...vars, [active]: { ...v, ...patch } });
  const copyToAll = () => setVars(Object.fromEntries(platforms.map((p) => [p.id, { ...v, platform: p.id }])));

  function submit(intent: "draft" | "submit") {
    setError("");
    start(async () => {
      const list = Object.values(vars).filter((x) => x.caption.trim() || x.hashtags.trim() || x.media_ids.length || x.account_ids?.length);
      const res = await saveContent(slug, { id: initial?.id, title, scheduled_local: when, needs_approval: needs, campaign_id: campaign || null, variants: list, intent });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="space-y-5">
      {initial?.review_note && <p className="rounded-xl bg-warning/10 p-3 text-sm text-warning">Changes needed: {initial.review_note}</p>}
      <Card className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Website launch reel" />
        </div>
        <div>
          <Label htmlFor="when">{`Publish time (${timezone}, ${gmtLabel(timezone)})`}</Label>
          <Input id="when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </div>
        {!!campaigns.length && (
          <div>
            <Label htmlFor="campaign">Campaign (optional)</Label>
            <select id="campaign" value={campaign} onChange={(e) => setCampaign(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-card px-2 text-sm">
              <option value="">None</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" checked={needs} onChange={(e) => setNeeds(e.target.checked)} className="accent-[var(--primary)]" />
          Needs approval before publishing
        </label>
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {platforms.map((p) => {
            const x = vars[p.id];
            const filled = x.caption.trim() || x.media_ids.length;
            return (
              <button key={p.id} type="button" onClick={() => setActive(p.id)}
                className={cn("flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm transition", active === p.id ? "bg-primary text-primary-fg" : "bg-border/50 hover:bg-border")}>
                {p.name}{filled ? <Check size={13} /> : null}
              </button>
            );
          })}
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="caption">Caption</Label>
            <span className={cn("text-xs", v.caption.length > max ? "text-danger" : "text-muted")}>{v.caption.length} / {max}</span>
          </div>
          <textarea id="caption" rows={6} value={v.caption} onChange={(e) => set({ caption: e.target.value })}
            className="w-full rounded-xl border border-border bg-card p-3 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
        <div>
          <Label htmlFor="tags">Hashtags</Label>
          <Input id="tags" value={v.hashtags} onChange={(e) => set({ hashtags: e.target.value })} placeholder="#launch #webdesign" />
        </div>
        <div>
          <Label>Media</Label>
          {!media.length ? <p className="text-sm text-muted">Upload files in the Media page first.</p> : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {media.map((m) => {
                const on = v.media_ids.includes(m.id);
                return (
                  <button key={m.id} type="button" title={m.name}
                    onClick={() => set({ media_ids: on ? v.media_ids.filter((i) => i !== m.id) : [...v.media_ids, m.id] })}
                    className={cn("relative aspect-square overflow-hidden rounded-xl border-2 bg-border/40 text-[10px]", on ? "border-primary" : "border-transparent")}>
                    {m.mime.startsWith("image/") && m.url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                      : <span className="flex h-full items-center justify-center p-1 text-muted">{m.name}</span>}
                    {on && <span className="absolute right-1 top-1 rounded-full bg-primary p-0.5 text-primary-fg"><Check size={10} /></span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div>
          <Label>Post to</Label>
          {!accounts.some((a) => a.platform === active) ? (
            <p className="text-sm text-muted">No account added for this platform. It will be marked Manual Publishing Required. Add accounts on the Accounts page.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {accounts.filter((a) => a.platform === active).map((a) => {
                const on = (v.account_ids ?? []).includes(a.id);
                return (
                  <label key={a.id} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-sm", on ? "border-primary bg-primary/5" : "border-border")}>
                    <input type="checkbox" checked={on} className="accent-[var(--primary)]"
                      onChange={() => set({ account_ids: on ? (v.account_ids ?? []).filter((i) => i !== a.id) : [...(v.account_ids ?? []), a.id] })} />
                    {a.display_name}
                  </label>
                );
              })}
            </div>
          )}
        </div>
        {platforms.length > 1 && (
          <button type="button" onClick={copyToAll} className="text-xs text-primary hover:underline">Copy this platform to all others</button>
        )}
      </Card>

      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => submit("submit")} disabled={pending}>{needs ? "Send for approval" : when ? "Schedule" : "Mark ready"}</Button>
        <Button variant="outline" onClick={() => submit("draft")} disabled={pending}>Save draft</Button>
        <Button variant="ghost" onClick={() => router.back()} disabled={pending}>Cancel</Button>
      </div>
    </div>
  );
}
