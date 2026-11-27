import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export const FREEZE_AFTER = 8;
export const EXTRA_RETRIES = 5;
export const RETRY_GAP_MS = 5 * 60 * 1000;

type Row = {
  email: string;
  failed_count: number;
  state: "ok" | "frozen" | "locked";
  retries_used: number;
  next_retry_at: string | null;
};

export async function audit(action: string, email: string, details: Record<string, unknown> = {}, userId?: string) {
  const db = createAdminClient();
  await db.from("audit_logs").insert({ action, email, user_id: userId ?? null, details });
}

async function notifyMaster(title: string, body: string) {
  const db = createAdminClient();
  const { data: masters } = await db.from("profiles").select("id").eq("is_master", true);
  if (!masters?.length) return;
  await db.from("notifications").insert(
    masters.map((m) => ({ user_id: m.id, title, body, severity: "critical" })),
  );
}

export async function getState(email: string): Promise<Row | null> {
  const db = createAdminClient();
  const { data } = await db.from("login_security").select("*").eq("email", email).maybeSingle();
  return (data as Row) ?? null;
}

/** Returns an error message if this email may not try to log in right now. */
export async function checkAllowed(email: string): Promise<string | null> {
  const row = await getState(email);
  if (!row) return null;
  if (row.state === "locked") return "Account locked. Only the master can unlock it.";
  if (row.state === "frozen" && row.next_retry_at) {
    const wait = new Date(row.next_retry_at).getTime() - Date.now();
    if (wait > 0) {
      return `Account frozen. Try again in ${Math.ceil(wait / 60000)} min. Retries left: ${EXTRA_RETRIES - row.retries_used}.`;
    }
  }
  return null;
}

export async function recordFailure(email: string) {
  const db = createAdminClient();
  const row = (await getState(email)) ?? {
    email, failed_count: 0, state: "ok" as const, retries_used: 0, next_retry_at: null,
  };
  const now = Date.now();
  let msg = "Wrong email or password.";

  if (row.state === "ok") {
    row.failed_count += 1;
    if (row.failed_count >= FREEZE_AFTER) {
      row.state = "frozen";
      row.retries_used = 0;
      row.next_retry_at = new Date(now + RETRY_GAP_MS).toISOString();
      await notifyMaster("Account frozen", `${email} entered a wrong password ${FREEZE_AFTER} times and is frozen.`);
      await audit("auth.frozen", email);
      msg = `Too many wrong tries. Account frozen. You get ${EXTRA_RETRIES} more tries, 5 minutes apart.`;
    } else {
      msg = `Wrong email or password. ${FREEZE_AFTER - row.failed_count} tries left before freeze.`;
    }
  } else if (row.state === "frozen") {
    row.retries_used += 1;
    await notifyMaster("Wrong password on frozen account", `${email} failed retry ${row.retries_used} of ${EXTRA_RETRIES}.`);
    if (row.retries_used >= EXTRA_RETRIES) {
      row.state = "locked";
      row.next_retry_at = null;
      await notifyMaster("Account locked", `${email} is locked. Only you can unlock it from /admin.`);
      await audit("auth.locked", email);
      msg = "Account locked. Only the master can unlock it.";
    } else {
      row.next_retry_at = new Date(now + RETRY_GAP_MS).toISOString();
      msg = `Wrong password. Retries left: ${EXTRA_RETRIES - row.retries_used}. Next try in 5 min.`;
    }
  }

  await db.from("login_security").upsert({ ...row, updated_at: new Date().toISOString() });
  await audit("auth.login_failed", email, { state: row.state, failed_count: row.failed_count });
  return msg;
}

export async function recordSuccess(email: string, userId: string) {
  const db = createAdminClient();
  await db.from("login_security").delete().eq("email", email);
  await audit("auth.login_success", email, {}, userId);
}
