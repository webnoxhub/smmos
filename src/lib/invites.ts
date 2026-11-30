import "server-only";
import { createHash, randomBytes } from "crypto";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { inviteEmail, sendMail } from "@/lib/mail";

export async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export type InviteResult = { path?: string; link?: string; emailed: boolean; note?: string; error?: string };

/** Creates the invite (the database stores only a hash of the secret) and emails the link when email is set up. */
export async function createInvite(supabase: SupabaseClient, opts: { workspaceId: string; workspaceName: string; email: string; role: string; invitedBy: string }): Promise<InviteResult> {
  const token = randomBytes(24).toString("hex");
  const token_hash = createHash("sha256").update(token).digest("hex");
  const { error } = await supabase.from("workspace_invites").insert({ workspace_id: opts.workspaceId, email: opts.email, role: opts.role, token_hash, invited_by: opts.invitedBy });
  if (error) return { emailed: false, error: error.message };
  const path = `/invite/${token}`;
  const link = `${await siteOrigin()}${path}`;
  const mail = inviteEmail({ workspaceName: opts.workspaceName, role: opts.role, link });
  const res = await sendMail(opts.email, mail.subject, mail.html, mail.text);
  return { path, link, emailed: res.sent, note: res.sent ? undefined : res.error };
}
