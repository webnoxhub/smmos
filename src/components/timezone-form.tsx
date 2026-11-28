"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { setTimezone } from "@/app/w/[slug]/settings/actions";

export function TimezoneForm({ slug, current }: { slug: string; current: string }) {
  const zones = (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
  const [tz, setTz] = useState(current);
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <form action={setTimezone.bind(null, slug)} className="space-y-3">
      <select name="timezone" value={tz} onChange={(e) => setTz(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-card px-2 text-sm sm:max-w-sm">
        {!zones.includes(tz) && <option value={tz}>{tz}</option>}
        {zones.map((z) => <option key={z} value={z}>{z}</option>)}
      </select>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Save timezone</Button>
        {device !== tz && <Button type="button" variant="outline" onClick={() => setTz(device)}>Use my device ({device})</Button>}
      </div>
    </form>
  );
}
