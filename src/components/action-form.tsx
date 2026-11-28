"use client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Props = {
  action: (form: FormData) => Promise<unknown>;
  success: string;
  confirm?: string;
  className?: string;
  children: React.ReactNode;
};

/** A form that runs a server action, shows a toast when it finishes, and asks first for risky actions. */
export function ActionForm({ action, success, confirm, className, children }: Props) {
  return (
    <form
      className={cn(className)}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      action={async (fd) => {
        try {
          const res = (await action(fd)) as { error?: string } | undefined;
          if (res?.error) toast.error(res.error);
          else toast.success(success);
        } catch {
          toast.error("Something went wrong. Try again.");
        }
      }}
    >
      {children}
    </form>
  );
}
