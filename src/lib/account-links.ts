/** Public profile link for a connected account, or null when there is no reliable one. */
export function accountUrl(platform: string, externalId: string | null | undefined, displayName: string, username?: string | null): string | null {
  const handle = (username ?? (displayName.startsWith("@") ? displayName : "")).replace(/^@/, "");
  if (platform === "facebook" && externalId && /^\d+$/.test(externalId)) return `https://www.facebook.com/${externalId}`;
  if (platform === "instagram" && /^[A-Za-z0-9._]+$/.test(handle)) return `https://www.instagram.com/${handle}/`;
  return null;
}
