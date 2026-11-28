import type { PlatformAdapter } from "../types";
import { PLATFORMS } from "@/lib/platforms";

/**
 * One adapter per platform. None of them can auto publish yet, because each platform needs its own
 * approved developer app and OAuth connection first. Until an adapter is switched on, the engine marks
 * the post "Manual Publishing Required" and never shows it as published.
 */
function pendingAdapter(platform: string): PlatformAdapter {
  return {
    platform,
    canAutoPublish: () => false,
    async publish() {
      return { kind: "manual", message: "Auto publishing is not connected for this platform yet." };
    },
  };
}

const registry = new Map<string, PlatformAdapter>(PLATFORMS.map((p) => [p.id, pendingAdapter(p.id)]));

export function getAdapter(platform: string): PlatformAdapter {
  return registry.get(platform) ?? pendingAdapter(platform);
}
