"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

// At the top the logo and the menu are big and sit a little lower. When you scroll, the logo slides and shrinks
// toward the top left corner, the menu toward the top right corner, and a frosted bar fades in behind them.
// Only transforms and opacity change, so it stays smooth and the page never jumps.
const MOVE = "transform-gpu transition-transform duration-[350ms] ease-[cubic-bezier(0.4,0,0.2,1)] will-change-transform";

export function HomeHeader({ loggedIn }: { loggedIn: boolean }) {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    // two thresholds, so it does not flicker around one scroll position
    const onScroll = () => setSmall((s) => (s ? window.scrollY > 8 : window.scrollY > 40));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30">
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 border-b bg-background/70 backdrop-blur-xl transition-[opacity,transform] duration-[350ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
            small ? "translate-y-0 border-border/60 opacity-100 shadow-sm" : "-translate-y-2 border-transparent opacity-0",
          )}
        />
        <div className="relative mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="Webnox Social home" className={cn("origin-top-left", MOVE, small ? "translate-x-0 translate-y-0 scale-100" : "translate-y-4 scale-[1.45] sm:translate-y-5")}>
            <Logo size={32} />
          </Link>
          <nav className={cn("flex origin-top-right items-center gap-1", MOVE, small ? "translate-y-0 scale-100" : "translate-y-4 scale-[1.18] sm:translate-y-5")}>
            <a href="#features" className="hidden rounded-xl px-3 py-2 text-sm text-muted hover:text-foreground sm:block">Features</a>
            <a href="#join" className="hidden rounded-xl px-3 py-2 text-sm text-muted hover:text-foreground sm:block">Join us</a>
            <ThemeToggle />
            <Link href={loggedIn ? "/workspaces" : "/login"}>
              <Button type="button" variant="outline" className="h-9">{loggedIn ? "Open app" : "Log in"}</Button>
            </Link>
          </nav>
        </div>
      </header>
      {/* keeps the page from jumping under the fixed header */}
      <div aria-hidden className="h-20 sm:h-24" />
    </>
  );
}
