import "server-only";

export const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v23.0";
export const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

export const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
  "business_management",
];

export const metaConfigured = () => !!(process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.TOKEN_ENCRYPTION_KEY);

export type GraphError = { code?: number; error_subcode?: number; message?: string };

export async function graph<T>(path: string, init: { method?: "GET" | "POST"; params?: Record<string, string>; token?: string } = {}): Promise<{ ok: true; data: T } | { ok: false; status: number; error: GraphError }> {
  const url = new URL(path.startsWith("http") ? path : `${GRAPH}/${path}`);
  const body = new URLSearchParams();
  const method = init.method ?? "GET";
  for (const [k, v] of Object.entries(init.params ?? {})) (method === "GET" ? url.searchParams : body).set(k, v);
  if (init.token) (method === "GET" ? url.searchParams : body).set("access_token", init.token);
  try {
    const res = await fetch(url, { method, body: method === "POST" ? body : undefined, signal: AbortSignal.timeout(30_000) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) return { ok: false, status: res.status, error: json.error ?? {} };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, status: 0, error: { message: "Network error talking to Meta" } };
  }
}

/** Sorts a Meta error into what the engine should do next. */
export function classify(status: number, e: GraphError): "temporary" | "needs_action" {
  const c = e.code ?? 0;
  if (status === 0 || status >= 500) return "temporary";
  if ([1, 2, 4, 17, 32, 341, 613].includes(c)) return "temporary";
  return "needs_action"; // 190 and 102 mean the login expired; 200-299 means a missing permission
}
