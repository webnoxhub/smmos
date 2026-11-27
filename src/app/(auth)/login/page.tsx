import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import { login } from "../actions";

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Log in to open your workspaces.">
      <AuthForm
        action={login}
        submit="Log in"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
      <div className="mt-4 flex justify-between text-sm text-muted">
        <Link href="/forgot-password" className="hover:text-primary">Forgot password?</Link>
        <Link href="/signup" className="hover:text-primary">Create account</Link>
      </div>
    </AuthShell>
  );
}
