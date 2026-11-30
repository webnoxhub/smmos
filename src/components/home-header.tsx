"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

// Big and clear at the top of the page. After a little scrolling it shrinks and turns into frosted glass.
export function HomeHeader({ loggedIn }: { loggedIn: boolean }) {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const onScroll = () => setSmall(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-30 border-b transition-all duration-300 ease-out",
          small ? "border-border/60 bg-background/70 shadow-sm backdrop-blur-xl" : "border-transparent bg-transparent",
        )}
      >
        <div className={cn("mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 transition-all duration-300 ease-out", small ? "h-14" : "h-20 sm:h-24")}>
          <Link href="/" aria-label="Webnox Social home" className="origin-left">
            <Logo size={small ? 30 : 46} className={cn("transition-all duration-300", small ? "text-base" : "text-xl sm:text-2xl")} />
          </Link>
          <nav className="flex items-center gap-1">
            <a href="#features" className={cn("hidden rounded-xl px-3 py-2 text-muted transition-all hover:text-foreground sm:block", small ? "text-sm" : "text-base")}>Features</a>
            <a href="#join" className={cn("hidden rounded-xl px-3 py-2 text-muted transition-all hover:text-foreground sm:block", small ? "text-sm" : "text-base")}>Join us</a>
            <ThemeToggle />
            <Link href={loggedIn ? "/workspaces" : "/login"}>
              <Button type="button" variant="outline" className={cn("transition-all", small ? "h-9" : "h-11 px-5")}>{loggedIn ? "Open app" : "Log in"}</Button>
            </Link>
          </nav>
        </div>
      </header>
      {/* keeps the page from jumping under the fixed header */}
      <div aria-hidden className="h-20 sm:h-24" />
    </>
  );
}
