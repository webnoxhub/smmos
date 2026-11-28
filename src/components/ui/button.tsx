"use client";
import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "danger";
};

export function Button({ className, variant = "primary", type, disabled, children, ...props }: Props) {
  const { pending } = useFormStatus();
  const isSubmit = type !== "button";
  const busy = pending && isSubmit;
  return (
    <button
      type={type}
      disabled={disabled || busy}
      className={cn(
        "inline-flex h-10 select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 active:scale-[0.97]",
        "disabled:pointer-events-none disabled:opacity-60",
        variant === "primary" && "bg-primary text-primary-fg shadow-sm hover:shadow-md hover:brightness-110",
        variant === "outline" && "border border-border bg-card hover:border-primary/40 hover:bg-primary/5",
        variant === "ghost" && "hover:bg-border/50",
        variant === "danger" && "bg-danger text-white shadow-sm hover:brightness-110",
        className,
      )}
      {...props}
    >
      {busy && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
}
