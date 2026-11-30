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
