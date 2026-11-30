import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { platformName } from "@/lib/platforms";

const esc = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // stops spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug);
  const supabase = await createClient();
  const { data } = await supabase
    .from("content_items")
    .select("title,status,scheduled_at,created_at,content_variants(platform,caption,hashtags),campaigns(name)")
    .eq("workspace_id", workspace.id).order("created_at", { ascending: false }).limit(5000);
  const rows = [["Title", "Status", "Scheduled (UTC)", "Created (UTC)", "Campaign", "Platforms", "Captions"]];
  for (const c of data ?? []) {
    const vs = (c.content_variants ?? []) as { platform: string; caption: string }[];
    const camp = c.campaigns as unknown as { name: string } | null;
    rows.push([c.title, c.status, c.scheduled_at ?? "", c.created_at, camp?.name ?? "", vs.map((v) => platformName(v.platform)).join(", "), vs.map((v) => `${platformName(v.platform)}: ${v.caption}`).join(" | ")]);
  }
  return new Response(rows.map((r) => r.map(esc).join(",")).join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${workspace.slug}-content.csv"` },
  });
}
