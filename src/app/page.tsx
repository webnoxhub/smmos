import Link from "next/link";
import { headers } from "next/headers";
import { ArrowRight, CalendarClock, CheckCheck, Layers, ShieldCheck, Sparkles, Users2 } from "lucide-react";
import { getUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { HeroArt } from "@/components/hero-art";
import { EnterWorkspace } from "@/components/enter-workspace";
import { JoinForm } from "@/components/join-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

const features = (host: string) => [
  { icon: Layers, title: "A workspace for every business", text: `Each business gets its own private space with its own team, accounts, media and address, like ${host}/wh.` },
  { icon: CalendarClock, title: "Plan on a calendar", text: "See every post by day, schedule in your own timezone, or click a day to add a post." },
  { icon: CheckCheck, title: "Approval before publishing", text: "Drafts can go to a reviewer first. They approve it or send it back with a note." },
  { icon: Sparkles, title: "AI that helps you write", text: "Captions, hashtags and a quality check for each post. The AI suggests, you decide." },
  { icon: Users2, title: "Team roles", text: "Owner, admin, editor, approver and viewer. Everyone sees only what they should." },
  { icon: ShieldCheck, title: "Secure by design", text: "Business data is separated, logins are locked after too many wrong tries, and every action is logged." },
];

const steps = (host: string) => [
  { n: "1", title: "Ask to join", text: "Send a request below. We set up a workspace for your business." },
  { n: "2", title: "Open your address", text: `You get a short address, for example ${host}/wh. Your team logs in there.` },
  { n: "3", title: "Plan and publish", text: "Write posts, get them approved and publish. Facebook and Instagram can publish automatically." },
];

const PLATFORMS = [
  ["Facebook", true], ["Instagram", true], ["TikTok", false], ["YouTube", false], ["X", false], ["LinkedIn", false], ["Pinterest", false],
] as const;

export default async function Home() {
  const user = await getUser();
  const host = (await headers()).get("host") ?? "yourdomain.com";
  const FEATURES = features(host);
  const STEPS = steps(host);
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="Webnox Social home"><Logo /></Link>
          <nav className="flex items-center gap-1">
            <a href="#features" className="hidden rounded-xl px-3 py-2 text-sm text-muted hover:text-foreground sm:block">Features</a>
            <a href="#join" className="hidden rounded-xl px-3 py-2 text-sm text-muted hover:text-foreground sm:block">Join us</a>
            <ThemeToggle />
            <Link href={user ? "/workspaces" : "/login"}><Button type="button" variant="outline" className="h-9">{user ? "Open app" : "Log in"}</Button></Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-success" /> Built for agencies and small businesses
              </span>
              <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
                Run social media for every business, <span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">from one calm place.</span>
              </h1>
              <p className="max-w-xl text-base text-muted sm:text-lg">
                Plan posts, get them approved, and publish. Each business has its own private workspace, team and address. AI helps you write captions and hashtags.
              </p>
              <div className="flex flex-col items-start gap-3">
                <div className="flex flex-wrap gap-3">
                  <a href="#join"><Button type="button" className="h-11 px-6">Want to join us <ArrowRight size={16} /></Button></a>
                  {user && <Link href="/workspaces"><Button type="button" variant="outline" className="h-11 px-5">Go to my workspaces</Button></Link>}
                </div>
                <EnterWorkspace />
              </div>
            </div>
            <div className="mx-auto w-full max-w-lg"><HeroArt /></div>
          </div>
        </section>

        <section id="features" className="border-y border-border/60 bg-card/40">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className="text-2xl font-semibold sm:text-3xl">Everything in one workspace</h2>
            <p className="mt-2 max-w-2xl text-muted">Simple tools for planning, approving and publishing, without a pile of different apps.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><f.icon size={20} /></span>
                  <h3 className="mt-4 font-medium">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-semibold sm:text-3xl">How it works</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-border bg-card p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-fg">{s.n}</span>
                <h3 className="mt-4 font-medium">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <h3 className="text-sm font-medium text-muted">Platforms</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {PLATFORMS.map(([name, auto]) => (
                <span key={name} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm">
                  {name}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${auto ? "bg-success/15 text-success" : "bg-border/70 text-muted"}`}>{auto ? "Auto publish" : "Manual publish for now"}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section id="join" className="border-t border-border/60 bg-card/40">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-5">
            <div className="space-y-3 lg:col-span-2">
              <h2 className="text-2xl font-semibold sm:text-3xl">Want to join us?</h2>
              <p className="text-muted">Tell us a little about your business. We will create your workspace and get in touch on your email.</p>
              <ul className="space-y-2 pt-2 text-sm text-muted">
                <li className="flex gap-2"><CheckCheck size={16} className="mt-0.5 shrink-0 text-success" /> Your own private workspace and address</li>
                <li className="flex gap-2"><CheckCheck size={16} className="mt-0.5 shrink-0 text-success" /> Invite your team with the right roles</li>
                <li className="flex gap-2"><CheckCheck size={16} className="mt-0.5 shrink-0 text-success" /> Connect several pages of the same platform</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm lg:col-span-3"><JoinForm /></div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
          <Logo size={26} className="text-foreground" />
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-foreground">Log in</Link>
            <Link href="/master-login" className="hover:text-foreground">Master login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
