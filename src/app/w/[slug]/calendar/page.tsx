import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { STATUS, platformName } from "@/lib/platforms";
import { gmtLabel, utcToLocal } from "@/lib/utils";

function ViewToggle({ slug, active }: { slug: string; active: "month" | "list" }) {
  const cls = (on: boolean) => `rounded-xl px-3 py-1.5 text-sm ${on ? "bg-primary text-primary-fg" : "bg-border/50 hover:bg-border"}`;
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">Calendar</h1>
      <div className="flex gap-1.5">
        <Link href={`/w/${slug}/calendar`} className={cls(active === "month")}>Month</Link>
        <Link href={`/w/${slug}/calendar?view=list`} className={cls(active === "list")}>List</Link>
      </div>
    </div>
  );
}

export default async function CalendarPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ m?: string; view?: string }> }) {
  const { slug } = await params;
  const { m, view } = await searchParams;
  const { workspace, role } = await requireWorkspace(slug);
  const canEdit = ["owner", "admin", "editor"].includes(role);
  if (view === "list") {
    const supabase = await createClient();
    const { data: upcoming } = await supabase.from("content_items").select("id,title,status,scheduled_at,content_variants(platform)")
      .eq("workspace_id", workspace.id).gte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(200);
    const dayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: workspace.timezone, weekday: "long", day: "numeric", month: "long" });
    const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: workspace.timezone, timeStyle: "short" });
    const groups = new Map<string, typeof upcoming>();
    for (const it of upcoming ?? []) {
      const k = dayFmt.format(new Date(it.scheduled_at!));
      groups.set(k, [...(groups.get(k) ?? []), it]);
    }
    return (
      <div className="space-y-5">
        <ViewToggle slug={slug} active="list" />
        {!upcoming?.length ? <Card className="py-10 text-center text-sm text-muted">Nothing scheduled ahead.</Card> : [...groups.entries()].map(([day, list]) => (
          <div key={day} className="space-y-2">
            <h2 className="text-sm font-medium text-muted">{day}</h2>
            <Card className="divide-y divide-border p-0">
              {list!.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                  <span className="w-14 shrink-0 text-muted">{timeFmt.format(new Date(p.scheduled_at!))}</span>
                  {canEdit ? <Link href={`/w/${slug}/content/${p.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-primary">{p.title}</Link> : <span className="min-w-0 flex-1 truncate font-medium">{p.title}</span>}
                  <span className="text-xs text-muted">{(p.content_variants as { platform: string }[]).map((v) => platformName(v.platform)).join(", ")}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS[p.status]?.cls}`}>{STATUS[p.status]?.label}</span>
                </div>
              ))}
            </Card>
          </div>
        ))}
        <p className="text-xs text-muted">Times shown in {workspace.timezone} ({gmtLabel(workspace.timezone)}).</p>
      </div>
    );
  }
  const nowLocal = utcToLocal(new Date().toISOString(), workspace.timezone);
  const ym = /^\d{4}-\d{2}$/.test(m ?? "") ? m! : nowLocal.slice(0, 7);
  const [y, mo] = ym.split("-").map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const shift = (d: number) => { const t = new Date(Date.UTC(y, mo - 1 + d, 1)); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`; };

  const from = new Date(Date.UTC(y, mo - 1, 1) - 36 * 3600e3).toISOString();
  const to = new Date(Date.UTC(y, mo, 1) + 36 * 3600e3).toISOString();
  const supabase = await createClient();
  const { data: items } = await supabase.from("content_items").select("id,title,status,scheduled_at").eq("workspace_id", workspace.id).gte("scheduled_at", from).lte("scheduled_at", to).order("scheduled_at");
  const byDay = new Map<number, { id: string; title: string; status: string; time: string }[]>();
  for (const it of items ?? []) {
    const l = utcToLocal(it.scheduled_at, workspace.timezone);
    if (l.slice(0, 7) !== ym) continue;
    const d = Number(l.slice(8, 10));
    byDay.set(d, [...(byDay.get(d) ?? []), { id: it.id, title: it.title, status: it.status, time: l.slice(11, 16) }]);
  }
  const today = nowLocal.slice(0, 7) === ym ? Number(nowLocal.slice(8, 10)) : -1;
  const todayStr = nowLocal.slice(0, 10);
  const isFuture = (d: number) => `${ym}-${String(d).padStart(2, "0")}` >= todayStr;
  const cells = [...Array(lead).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className="space-y-5">
      <ViewToggle slug={slug} active="month" />
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">{first.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
        <div className="flex gap-1">
          <Link href={`/w/${slug}/calendar?m=${shift(-1)}`} className="rounded-xl border border-border p-2 hover:bg-border/40" aria-label="Previous month"><ChevronLeft size={16} /></Link>
          <Link href={`/w/${slug}/calendar?m=${shift(1)}`} className="rounded-xl border border-border p-2 hover:bg-border/40" aria-label="Next month"><ChevronRight size={16} /></Link>
        </div>
      </div>
      <Card className="overflow-x-auto p-0">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 border-b border-border text-center text-xs text-muted">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="p-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => (
              <div key={i} className={`group relative min-h-24 border-b border-r border-border p-1.5 [&:nth-child(7n)]:border-r-0 ${d > 0 && canEdit && isFuture(d) ? "hover:bg-primary/5" : ""}`}>
                {d > 0 && canEdit && isFuture(d) && (
                  <Link href={`/w/${slug}/content/new?date=${ym}-${String(d).padStart(2, "0")}`} aria-label={`Add a post on day ${d}`} className="absolute inset-0">
                    <Plus size={14} className="absolute right-1.5 top-1.5 text-muted opacity-0 transition group-hover:opacity-100" />
                  </Link>
                )}
                {d > 0 && (
                  <div className="pointer-events-none relative">
                    <div className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${d === today ? "bg-primary text-primary-fg" : "text-muted"}`}>{d}</div>
                    <div className="space-y-1">
                      {(byDay.get(d) ?? []).map((p) => {
                        const cls = `pointer-events-auto block truncate rounded-md px-1.5 py-0.5 text-[11px] ${STATUS[p.status]?.cls}`;
                        return canEdit
                          ? <Link key={p.id} href={`/w/${slug}/content/${p.id}`} className={cls}>{p.time} {p.title}</Link>
                          : <span key={p.id} className={cls}>{p.time} {p.title}</span>;
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </Card>
      <p className="text-xs text-muted">{canEdit ? "Click a day to add a post. " : ""}Times shown in {workspace.timezone} ({gmtLabel(workspace.timezone)}).</p>
    </div>
  );
}
