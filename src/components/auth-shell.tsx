import { Sparkles } from "lucide-react";
import Aurora from "@/components/react-bits/Aurora";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60">
        <Aurora colorStops={["#4F46E5", "#2563EB", "#7C3AED"]} />
      </div>
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card/90 p-7 shadow-xl backdrop-blur">
        <div className="mb-6 flex items-center gap-2 font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-fg">
            <Sparkles size={18} />
          </span>
          Social Workspace OS
        </div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mb-5 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}
