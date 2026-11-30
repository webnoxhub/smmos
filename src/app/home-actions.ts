"use server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanSlug, slugError } from "@/lib/slug";

/** Tells the home page whether a workspace address exists. It reveals nothing else about the workspace. */
export async function checkWorkspace(raw: string): Promise<{ slug?: string; error?: string }> {
  const slug = cleanSlug(raw.replace(/^https?:\/\/[^/]+\//, "").replace(/^\/+/, "").split("/")[0] ?? "");
  if (slugError(slug)) return { error: "We could not find that workspace. Check the address." };
  const { data } = await createAdminClient().from("workspaces").select("id").eq("slug", slug).maybeSingle();
  return data ? { slug } : { error: "We could not find that workspace. Check the address." };
}

export type JoinState = { error?: string; done?: boolean };

export async function submitJoinRequest(_: JoinState, form: FormData): Promise<JoinState> {
  if (String(form.get("website") ?? "")) return { done: true }; // hidden field that only bots fill
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  const business = String(form.get("business") ?? "").trim().slice(0, 120);
  const message = String(form.get("message") ?? "").trim().slice(0, 800);
  if (name.length < 2) return { error: "Please enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email." };

  const db = createAdminClient();
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await db.from("join_requests").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since);
  if ((count ?? 0) >= 3) return { error: "We already have your request. We will contact you soon." };

  const { error } = await db.from("join_requests").insert({ name, email, business: business || null, message: message || null });
  if (error) return { error: "Could not send your request. Please try again." };
  const { data: masters } = await db.from("profiles").select("id").eq("is_master", true);
  if (masters?.length) {
    await db.from("notifications").insert(masters.map((m) => ({ user_id: m.id, title: "New join request", body: `${name}${business ? ` (${business})` : ""} wants to join.`, severity: "info" })));
  }
  return { done: true };
}
