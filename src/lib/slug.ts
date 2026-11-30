// Workspace addresses live at the top of the site, so they must never clash with a real page.
export const RESERVED_SLUGS = new Set([
  "login", "signup", "forgot-password", "reset-password", "master-login", "admin", "master", "workspaces", "account",
  "notifications", "invite", "auth", "api", "w", "join", "about", "contact", "help", "support", "privacy",
  "terms", "settings", "dashboard", "app", "www", "static", "public", "_next", "favicon", "robots", "sitemap",
]);

export function cleanSlug(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
}

/** Returns an error message, or null when the address is fine. */
export function slugError(slug: string): string | null {
  if (slug.length < 2) return "The address needs at least 2 letters or numbers.";
  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(slug)) return "Use only small letters, numbers and hyphens.";
  if (RESERVED_SLUGS.has(slug)) return "This address is reserved. Choose another.";
  return null;
}
