"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireMaster } from "@/lib/auth";
import { cleanSlug, slugError } from "@/lib/slug";
import { PLATFORMS } from "@/lib/platforms";
import { createInvite } from "@/lib/invites";

export type CreateState = { error?: string; created?: { slug: string; name: string; email: string; path?: string; emailed: boolean; note?: string } };

// Only the master creates workspaces. The database checks this too.
export async function createWorkspace(_: CreateState, form: FormData): Promise<CreateState> {
  const master = await requireMaster();
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  if (name.length < 2) return { error: "Enter a workspace name." };
  const slug = cleanSlug(String(form.get("slug") ?? ""));
  const bad = slugError(slug);
  if (bad) return { error: bad };
  const ownerEmail = String(form.get("owner_email") ?? "").trim().toLowerCase();
  if (ownerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) return { error: "Enter a valid email for the client, or leave it empty." };
  const valid = PLATFORMS.map((p) => p.id as string);
  const platforms = form.getAll("platforms").map(String).filter((p) => valid.includes(p));
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_workspace", { p_name: name, p_slug: slug, p_platforms: platforms });
  if (error) return { error: /duplicate|unique/i.test(error.message) ? "That address is already taken. Choose another." : error.message };
  if (!ownerEmail) redirect(`/${slug}`);

  // The client becomes the owner of this workspace when they open the link.
  const inv = await createInvite(supabase, { workspaceId: id as string, workspaceName: name, email: ownerEmail, role: "owner", invitedBy: master.id });
  await supabase.from("audit_logs").insert({ workspace_id: id, user_id: master.id, action: "team.invited", details: { email: ownerEmail, role: "owner" } });
  if (inv.error) return { error: `The workspace was created at /${slug}, but the invite failed: ${inv.error}` };
  return { created: { slug, name, email: ownerEmail, path: inv.path, emailed: inv.emailed, note: inv.note } };
}
