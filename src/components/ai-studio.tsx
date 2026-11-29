"use client";
import { useState, useTransition } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { auditPost, generateCaptions, suggestBestTime, type AuditResult, type BestTimeResult, type CaptionResult } from "@/app/w/[slug]/ai/actions";

type Platform = { id: string; name: string };
type Post = { id: string; title: string };

const select = "h-10 w-full rounded-xl border border-border bg-card px-2 text-sm";

function Copy1({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button type="button" variant="outline" className="h-8 px-3 text-xs" onClick={async () => {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    }}>
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? "Copied" : label}
    </Button>
  );
}

function Run({ children, pending }: { children: React.ReactNode; pending: boolean }) {
  return (
    <Button type="submit" disabled={pending}>
      <Sparkles size={15} /> {pending ? "Thinking..." : children}
    </Button>
  );
}

export function AiStudio({ slug, platforms, posts }: { slug: string; platforms: Platform[]; posts: Post[] }) {
  const [tab, setTab] = useState<"captions" | "time" | "audit">("captions");
  const [pending, start] = useTransition();
  const [captions, setCaptions] = useState<CaptionResult | null>(null);
  const [time, setTime] = useState<BestTimeResult | null>(null);
  const [audit, setAudit] = useState<AuditResult | null>(null);

  function run<T>(fn: (fd: FormData) => Promise<{ error?: string; result?: T }>, set: (r: T | null) => void) {
    return (fd: FormData) => start(async () => {
      const res = await fn(fd);
      if (res.error) toast.error(res.error);
      set(res.result ?? null);
    });
  }

  const tabs = [["captions", "Captions and hashtags"], ["time", "Best time"], ["audit", "Content check"]] as const;
  const sev = { high: "bg-danger/15 text-danger", medium: "bg-warning/15 text-warning", low: "bg-border/70 text-muted" };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {tabs.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("rounded-xl px-3 py-1.5 text-sm transition", tab === k ? "bg-primary text-primary-fg" : "bg-border/50 hover:bg-border")}>{label}</button>
        ))}
      </div>

      {tab === "captions" && (
        <>
          <Card>
            <form action={run((fd) => generateCaptions(slug, fd), setCaptions)} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="brief">What is the post about?</Label>
                <textarea id="brief" name="brief" rows={3} required placeholder="We launched a new website design package for small shops, 20% off this week" className="w-full rounded-xl border border-border bg-card p-3 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div>
                <Label htmlFor="platform">Platform</Label>
                <select id="platform" name="platform" className={select}>{platforms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              </div>
              <div>
                <Label htmlFor="tone">Tone</Label>
                <select id="tone" name="tone" className={select}>{["friendly", "professional", "playful", "bold", "calm"].map((t) => <option key={t}>{t}</option>)}</select>
              </div>
              <div><Run pending={pending}>Write captions</Run></div>
            </form>
          </Card>
          {captions && (
            <div className="space-y-3">
              {captions.options.map((o, i) => {
                const tags = o.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ");
                return (
                  <Card key={i} className="space-y-2">
                    <p className="whitespace-pre-wrap text-sm">{o.caption}</p>
                    <p className="text-sm text-primary">{tags}</p>
                    <Copy1 text={`${o.caption}\n\n${tags}`} label="Copy caption and hashtags" />
                  </Card>
                );
              })}
              <Card>
                <div className="mb-2 text-sm font-medium">SEO keywords</div>
                <div className="flex flex-wrap gap-1.5">{captions.keywords.map((k) => <span key={k} className="rounded-full bg-border/60 px-2.5 py-1 text-xs">{k}</span>)}</div>
              </Card>
              <p className="text-xs text-muted">Hashtags help people find the post but do not guarantee reach. Check the text before you use it.</p>
            </div>
          )}
        </>
      )}

      {tab === "time" && (
        <>
          <Card>
            <form action={run((fd) => suggestBestTime(slug, fd), setTime)} className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="p2">Platform</Label>
                <select id="p2" name="platform" className={select}>{platforms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              </div>
              <div>
                <Label htmlFor="aud">Who is your audience? (optional)</Label>
                <Input id="aud" name="audience" placeholder="Shop owners in Lahore, mostly on phones" />
              </div>
              <div><Run pending={pending}>Suggest times</Run></div>
            </form>
          </Card>
          {time && (
            <Card className="space-y-3">
              <p className="rounded-xl bg-warning/10 p-3 text-sm text-warning">{time.note}</p>
              <ul className="divide-y divide-border">
                {time.slots.map((s, i) => (
                  <li key={i} className="flex flex-wrap items-baseline gap-3 py-2.5 text-sm">
                    <span className="w-28 font-medium">{s.day}</span>
                    <span className="w-14 text-primary">{s.time}</span>
                    <span className="min-w-0 flex-1 text-muted">{s.reason}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      {tab === "audit" && (
        <>
          <Card>
            {!posts.length ? <p className="text-sm text-muted">Create a post first, then check it here.</p> : (
              <form action={run((fd) => auditPost(slug, fd), setAudit)} className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="cid">Post</Label>
                  <select id="cid" name="content_id" className={select}>{posts.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
                </div>
                <div><Run pending={pending}>Check post</Run></div>
              </form>
            )}
          </Card>
          {audit && (
            <Card className="space-y-3">
              <p className="text-sm">{audit.summary}</p>
              {!audit.issues.length ? <p className="rounded-xl bg-success/10 p-3 text-sm text-success">No problems found.</p> : (
                <ul className="divide-y divide-border">
                  {audit.issues.map((i, n) => (
                    <li key={n} className="space-y-1 py-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${sev[i.severity]}`}>{i.severity}</span>
                        <span className="text-xs text-muted">{i.platform}</span>
                      </div>
                      <div>{i.message}</div>
                      <div className="text-muted">Fix: {i.fix}</div>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted">These are suggestions only. Nothing was changed.</p>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
