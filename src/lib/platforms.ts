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

export const ACCOUNT_STATUS: Record<string, { label: string; cls: string }> = {
  connected: { label: "Connected", cls: "bg-success/15 text-success" },
  limited: { label: "Limited", cls: "bg-warning/15 text-warning" },
  reconnect_required: { label: "Reconnect required", cls: "bg-danger/15 text-danger" },
  not_approved: { label: "Not approved", cls: "bg-border/70 text-muted" },
};

export const JOB_STATUS: Record<string, { label: string; cls: string }> = {
  queued: { label: "Queued", cls: "bg-info/15 text-info" },
  publishing: { label: "Publishing", cls: "bg-info/15 text-info" },
  retry: { label: "Retrying", cls: "bg-warning/15 text-warning" },
  published: { label: "Published", cls: "bg-success/15 text-success" },
  failed: { label: "Failed", cls: "bg-danger/15 text-danger" },
  manual_required: { label: "Manual publishing required", cls: "bg-warning/15 text-warning" },
};
