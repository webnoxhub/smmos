"use client";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionForm } from "@/components/action-form";
import { gmtLabel } from "@/lib/utils";
import { setTimezone } from "@/app/[slug]/(settings)/settings/actions";

function offsetMinutes(tz: string) {
  const m = gmtLabel(tz).match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

export function TimezoneForm({ slug, current }: { slug: string; current: string }) {
  const [tz, setTz] = useState(current);
  const [q, setQ] = useState("");
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const zones = useMemo(() => {
    const all = (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    const list = all.includes(current) ? all : [current, ...all];
    return list.map((z) => ({ z, off: offsetMinutes(z), label: `(${gmtLabel(z)}) ${z.replace(/_/g, " ")}` })).sort((a, b) => a.off - b.off || a.z.localeCompare(b.z));
  }, [current]);

  const shown = zones.filter((x) => x.z === tz || x.label.toLowerCase().includes(q.toLowerCase()));
  const now = new Intl.DateTimeFormat("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" }).format(new Date());

  return (
    <ActionForm action={setTimezone.bind(null, slug)} success="Timezone saved" className="space-y-3">
      <Input placeholder="Search, for example Karachi or GMT+5" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-sm" />
      <select name="timezone" value={tz} onChange={(e) => setTz(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-card px-2 text-sm sm:max-w-sm">
        {shown.map((x) => <option key={x.z} value={x.z}>{x.label}</option>)}
      </select>
      <p className="text-sm text-muted">Time there right now: <span className="font-medium text-foreground">{now}</span></p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Save timezone</Button>
        {device !== tz && <Button type="button" variant="outline" onClick={() => { setQ(""); setTz(device); }}>Use my device ({gmtLabel(device)} {device.replace(/_/g, " ")})</Button>}
      </div>
    </ActionForm>
  );
}
