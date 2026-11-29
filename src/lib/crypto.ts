import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "crypto";

// Tokens are encrypted with AES-256-GCM. Each workspace gets its own key, derived from the master key.
function keyFor(workspaceId: string): Buffer {
  const master = process.env.TOKEN_ENCRYPTION_KEY;
  if (!master) throw new Error("TOKEN_ENCRYPTION_KEY is not set");
  const raw = Buffer.from(master, "base64");
  if (raw.length < 32) throw new Error("TOKEN_ENCRYPTION_KEY must be 32 bytes in base64");
  return Buffer.from(hkdfSync("sha256", raw, Buffer.from(workspaceId), Buffer.from("smmos-oauth-token"), 32));
}

export function encryptToken(plain: string, workspaceId: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", keyFor(workspaceId), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}

export function decryptToken(blob: string, workspaceId: string): string {
  const [iv, tag, enc] = blob.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", keyFor(workspaceId), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}
