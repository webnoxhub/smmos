import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import { masterLogin } from "../actions";

// Not linked anywhere and hidden from search engines. The master types the address.
export const metadata: Metadata = { title: "Webnox Social", robots: { index: false, follow: false } };

export default function MasterLoginPage() {
  return (
    <AuthShell title="Master login" subtitle="For the platform owner only. Team members use the normal login.">
      <div className="mb-4 flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary"><ShieldCheck size={16} /> Full access to every workspace</div>
      <AuthForm
        action={masterLogin}
        submit="Log in as master"
        fields={[
          { name: "email", label: "Master email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
      <p className="mt-4 text-sm text-muted"><Link href="/login" className="hover:text-primary">Team login</Link> · <Link href="/" className="hover:text-primary">Home</Link></p>
    </AuthShell>
  );
}
