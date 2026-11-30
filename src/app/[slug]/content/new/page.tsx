import { requireWorkspace } from "@/lib/auth";
import { metaConfigured } from "@/lib/meta";
import { linkedinConfigured } from "@/lib/linkedin";
import { createClient } from "@/lib/supabase/server";
import { Composer } from "@/components/composer";
import { loadMedia } from "../media-list";
import { utcToLocal } from "@/lib/utils";

export default async function NewContent({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ date?: string }> }) {
  const { slug } = await params;
  const { date } = await searchParams;
  const { workspace, role } = await requireWorkspace(slug, ["owner", "admin", "editor"]);
  const supabase = await createClient();
  const media = await loadMedia(supabase, workspace.id);
  const { data: accountRows } = await supabase.from("social_accounts").select("id,platform,display_name,status").eq("workspace_id", workspace.id).order("created_at");
  const { data: campaignRows } = await supabase.from("campaigns").select("id,name").eq("workspace_id", workspace.id).order("created_at", { ascending: false });
  const accounts = (accountRows ?? []) as { id: string; platform: string; display_name: string; status: string }[];
  // A day picked on the calendar: 9:00 that day, or the next full hour if it is today.
  let defaultWhen = "";
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const now = utcToLocal(new Date().toISOString(), workspace.timezone);
    defaultWhen = `${date}T09:00`;
    if (date === now.slice(0, 10)) {
      const h = Math.min(23, Number(now.slice(11, 13)) + 1);
      defaultWhen = `${date}T${String(h).padStart(2, "0")}:00`;
    }
  }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">New post</h1>
      <Composer slug={slug} enabled={workspace.enabled_platforms} media={media} accounts={accounts} metaReady={metaConfigured()} linkedinReady={linkedinConfigured()} canConnect={role === "owner" || role === "admin"} campaigns={campaignRows ?? []} timezone={workspace.timezone} defaultWhen={defaultWhen} />
    </div>
  );
}
