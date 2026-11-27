import { Sparkles } from "lucide-react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-primary/25 blur-3xl" style={{ animation: "float-slow 12s ease-in-out infinite" }} />
        <div className="absolute -bottom-24 -right-16 h-[28rem] w-[28rem] rounded-full bg-info/20 blur-3xl" style={{ animation: "float-slow 16s ease-in-out infinite reverse" }} />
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
