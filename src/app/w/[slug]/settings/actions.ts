"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function setTimezone(slug: string, form: FormData) {
  const { workspace, user } = await requireWorkspace(slug, ["owner", "admin"]);
  const tz = String(form.get("timezone") ?? "");
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    return;
  }
  const supabase = await createClient();
  await supabase.from("workspaces").update({ timezone: tz }).eq("id", workspace.id);
  await supabase.from("audit_logs").insert({ workspace_id: workspace.id, user_id: user.id, action: "workspace.timezone_changed", details: { timezone: tz } });
  revalidatePath(`/w/${slug}`, "layout");
}
