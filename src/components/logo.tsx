import { cn } from "@/lib/utils";

export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366F1" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#lg)" />
      <path d="M10 21.5 29.5 11.5 24 29l-4.6-7.2z" fill="#fff" />
      <path d="m19.4 21.8 10.1-10.3" stroke="#6366F1" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <circle cx="12" cy="10" r="1.6" fill="#fff" opacity=".85" />
      <circle cx="30" cy="30.5" r="1.2" fill="#fff" opacity=".6" />
    </svg>
  );
}

export function Logo({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-semibold tracking-tight", className)}>
      <LogoMark size={size} />
      <span className="leading-none">Webnox <span className="text-primary">Social</span></span>
    </span>
  );
}
