import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export const FREEZE_AFTER = 8;
export const EXTRA_RETRIES = 5;
export const RETRY_GAP_MS = 5 * 60 * 1000;

type Row = {
  email: string;
  failed_count: number;
  state: "active" | "frozen" | "locked";
  freeze_tries: number;
  next_try_at: string | null;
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
  if (row.state === "frozen" && row.next_try_at) {
    const wait = new Date(row.next_try_at).getTime() - Date.now();
    if (wait > 0) {
      return `Account frozen. Try again in ${Math.ceil(wait / 60000)} min. Retries left: ${EXTRA_RETRIES - row.freeze_tries}.`;
    }
  }
  return null;
}

export async function recordFailure(email: string) {
  const db = createAdminClient();
  const row = (await getState(email)) ?? {
    email, failed_count: 0, state: "active" as const, freeze_tries: 0, next_try_at: null,
  };
  const now = Date.now();
  let msg = "Wrong email or password.";

  if (row.state === "active") {
    row.failed_count += 1;
    if (row.failed_count >= FREEZE_AFTER) {
      row.state = "frozen";
      row.freeze_tries = 0;
      row.next_try_at = new Date(now + RETRY_GAP_MS).toISOString();
      await notifyMaster("Account frozen", `${email} entered a wrong password ${FREEZE_AFTER} times and is frozen.`);
      await audit("auth.frozen", email);
      msg = `Too many wrong tries. Account frozen. You get ${EXTRA_RETRIES} more tries, 5 minutes apart.`;
    } else {
      msg = `Wrong email or password. ${FREEZE_AFTER - row.failed_count} tries left before freeze.`;
    }
  } else if (row.state === "frozen") {
    row.freeze_tries += 1;
    await notifyMaster("Wrong password on frozen account", `${email} failed retry ${row.freeze_tries} of ${EXTRA_RETRIES}.`);
    if (row.freeze_tries >= EXTRA_RETRIES) {
      row.state = "locked";
      row.next_try_at = null;
      await notifyMaster("Account locked", `${email} is locked. Only you can unlock it from /master/security.`);
      await audit("auth.locked", email);
      msg = "Account locked. Only the master can unlock it.";
    } else {
      row.next_try_at = new Date(now + RETRY_GAP_MS).toISOString();
      msg = `Wrong password. Retries left: ${EXTRA_RETRIES - row.freeze_tries}. Next try in 5 min.`;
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
