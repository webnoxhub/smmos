import Link from "next/link";
import { Logo } from "@/components/logo";
import Aurora from "@/components/react-bits/Aurora";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60">
        <Aurora colorStops={["#4F46E5", "#2563EB", "#7C3AED"]} />
      </div>
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card/90 p-7 shadow-xl backdrop-blur">
        <Link href="/" aria-label="Webnox Social home" className="mb-6 inline-block"><Logo /></Link>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mb-5 mt-1 text-sm text-muted">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}
