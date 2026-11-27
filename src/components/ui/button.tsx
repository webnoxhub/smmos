import { cn } from "@/lib/utils";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "danger";
};

export function Button({ className, variant = "primary", ...props }: Props) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition disabled:opacity-50 disabled:pointer-events-none",
        variant === "primary" && "bg-primary text-primary-fg hover:opacity-90",
        variant === "outline" && "border border-border bg-card hover:bg-border/40",
        variant === "ghost" && "hover:bg-border/40",
        variant === "danger" && "bg-danger text-white hover:opacity-90",
        className,
      )}
      {...props}
    />
  );
}
