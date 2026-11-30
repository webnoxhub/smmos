import "server-only";

export const linkedinConfigured = () => !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET && process.env.TOKEN_ENCRYPTION_KEY);

// LinkedIn API versions are dated (YYYYMM) and retire after about a year. Change it in Vercel if LinkedIn says it is gone.
export const LI_VERSION = process.env.LINKEDIN_VERSION || "202606";

// openid and profile: who the person is. w_member_social: post on their behalf.
export const LI_SCOPES = ["openid", "profile", "w_member_social"];

export type LiResult<T> = { ok: true; status: number; data: T; headers: Headers } | { ok: false; status: number; message: string };

export async function li<T = unknown>(url: string, init: { method?: "GET" | "POST" | "PUT"; token?: string; json?: unknown; form?: Record<string, string>; body?: BodyInit; headers?: Record<string, string> } = {}): Promise<LiResult<T>> {
  const headers: Record<string, string> = { ...(init.headers ?? {}) };
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  let body: BodyInit | undefined = init.body;
  if (init.json !== undefined) { headers["Content-Type"] = "application/json"; body = JSON.stringify(init.json); }
  if (init.form) { headers["Content-Type"] = "application/x-www-form-urlencoded"; body = new URLSearchParams(init.form); }
  try {
    const res = await fetch(url, { method: init.method ?? "GET", headers, body, signal: AbortSignal.timeout(45_000) });
    const text = await res.text();
    let data: unknown = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
    if (!res.ok) return { ok: false, status: res.status, message: (data as { message?: string }).message ?? `LinkedIn answered ${res.status}` };
    return { ok: true, status: res.status, data: data as T, headers: res.headers };
  } catch {
    return { ok: false, status: 0, message: "Network error talking to LinkedIn" };
  }
}

/** LinkedIn post text treats these characters as special. A backslash in front makes them plain text. Hashtags stay. */
export function escapeCommentary(text: string): string {
  return text.replace(/([\\|{}@\[\]()<>*_~])/g, "\\$1");
}
