import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import { signup } from "../actions";

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" subtitle="Then create a workspace for your business.">
      <AuthForm
        action={signup}
        submit="Sign up"
        fields={[
          { name: "full_name", label: "Full name", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password (min 8)", type: "password", autoComplete: "new-password" },
        ]}
      />
      <p className="mt-4 text-sm text-muted">
        Already have an account? <Link href="/login" className="text-primary">Log in</Link>
      </p>
    </AuthShell>
  );
}
