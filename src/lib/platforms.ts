export const PLATFORMS = [
  { id: "facebook", name: "Facebook", max: 63206 },
  { id: "instagram", name: "Instagram", max: 2200 },
  { id: "tiktok", name: "TikTok", max: 2200 },
  { id: "youtube", name: "YouTube", max: 5000 },
  { id: "x", name: "X", max: 280 },
  { id: "linkedin", name: "LinkedIn", max: 3000 },
  { id: "pinterest", name: "Pinterest", max: 500 },
] as const;

export type PlatformId = (typeof PLATFORMS)[number]["id"];
export const platformName = (id: string) => PLATFORMS.find((p) => p.id === id)?.name ?? id;

export const STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-border/70 text-muted" },
  pending_review: { label: "Pending review", cls: "bg-warning/15 text-warning" },
  ready: { label: "Ready", cls: "bg-primary/10 text-primary" },
  scheduled: { label: "Scheduled", cls: "bg-info/15 text-info" },
  publishing: { label: "Publishing", cls: "bg-info/15 text-info" },
  published: { label: "Published", cls: "bg-success/15 text-success" },
  failed: { label: "Failed", cls: "bg-danger/15 text-danger" },
  manual_required: { label: "Manual publishing required", cls: "bg-warning/15 text-warning" },
};
