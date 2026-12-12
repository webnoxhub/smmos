import { Music2, Pin } from "lucide-react";
import { cn } from "@/lib/utils";

const BRAND: Record<string, { bg: string; label: string }> = {
  facebook: { bg: "#1877F2", label: "Facebook" },
  instagram: { bg: "linear-gradient(45deg,#F58529,#DD2A7B 55%,#8134AF)", label: "Instagram" },
  tiktok: { bg: "#111111", label: "TikTok" },
  youtube: { bg: "#FF0000", label: "YouTube" },
  x: { bg: "#111111", label: "X" },
  linkedin: { bg: "#0A66C2", label: "LinkedIn" },
  pinterest: { bg: "#E60023", label: "Pinterest" },
};

function Glyph({ platform, size }: { platform: string; size: number }) {
  const s = size;
  switch (platform) {
    case "facebook":
      return <span style={{ fontSize: s * 0.62, lineHeight: 1 }} className="font-bold">f</span>;
    case "linkedin":
      return <span style={{ fontSize: s * 0.46, lineHeight: 1 }} className="font-bold">in</span>;
    case "x":
      return <span style={{ fontSize: s * 0.5, lineHeight: 1 }} className="font-bold">X</span>;
    case "instagram":
      return (
        <svg width={s * 0.52} height={s * 0.52} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <rect x="3" y="3" width="18" height="18" rx="5.5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "youtube":
      return <svg width={s * 0.5} height={s * 0.5} viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13L19 12z" /></svg>;
    case "tiktok":
      return <Music2 size={s * 0.52} strokeWidth={2.6} />;
    case "pinterest":
      return <Pin size={s * 0.52} strokeWidth={2.4} />;
    default:
      return null;
  }
}

/** A small rounded tile in the platform's own color. */
export function PlatformIcon({ platform, size = 36, className }: { platform: string; size?: number; className?: string }) {
  const b = BRAND[platform];
  return (
    <span
      aria-label={b?.label ?? platform}
      className={cn("inline-flex shrink-0 items-center justify-center text-white shadow-sm", className)}
      style={{ width: size, height: size, borderRadius: size * 0.3, background: b?.bg ?? "#64748B" }}
    >
      <Glyph platform={platform} size={size} />
    </span>
  );
}
