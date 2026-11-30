"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit, checkAllowed, recordFailure, recordSuccess } from "@/lib/lockout";

export type FormState = { error?: string; message?: string };

async function doLogin(form: FormData, masterOnly: boolean): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter email and password." };

  const blocked = await checkAllowed(email);
  if (blocked) {
    await audit("auth.login_blocked", email);
    return { error: blocked };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.message?.toLowerCase().includes("email not confirmed")) {
      return { error: "Please confirm your email first." };
    }
    return { error: await recordFailure(email) };
  }
  if (masterOnly) {
    const { data: p } = await createAdminClient().from("profiles").select("is_master").eq("id", data.user.id).maybeSingle();
    if (!p?.is_master) {
      await supabase.auth.signOut();
      await audit("auth.master_login_denied", email, {}, data.user.id);
      return { error: "This login is for the master only. Use the normal login." };
    }
  }
  await recordSuccess(email, data.user.id);
  if (masterOnly) redirect("/workspaces");
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/workspaces");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  return doLogin(form, false);
}

export async function masterLogin(_: FormState, form: FormData): Promise<FormState> {
  return doLogin(form, true);
}

async function origin() {
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const fullName = String(form.get("full_name") ?? "").trim();
  const nextRaw = String(form.get("next") ?? "");
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/workspaces";
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: error.message };
  await audit("auth.signup", email, {}, data.user?.id);
  if (data.session) redirect(next);
  return { message: "Check your email to confirm your account." };
}

export async function forgotPassword(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
  });
  await audit("auth.password_reset_requested", email);
  return { message: "If that email exists, a reset link is on its way." };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  if (data.user?.email) await audit("auth.password_reset_done", data.user.email, {}, data.user.id);
  redirect("/workspaces");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Emails the master a link to create or reset the password. The master email is never shown to the visitor. */
export async function sendMasterPasswordLink(): Promise<{ error?: string }> {
  const db = createAdminClient();
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await db.from("audit_logs").select("id", { count: "exact", head: true }).eq("action", "auth.master_password_link").gte("created_at", since);
  if ((count ?? 0) >= 3) return { error: "Too many requests. Try again in an hour." };
  const { data: master } = await db.from("profiles").select("email").eq("is_master", true).order("created_at").limit(1).maybeSingle();
  await audit("auth.master_password_link", master?.email ?? "unknown");
  if (master?.email) {
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(master.email, { redirectTo: `${await origin()}/auth/callback?next=/reset-password` });
  }
  return {};
}
