import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import { login } from "../actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to open your workspaces.">
      <AuthForm
        action={login}
        submit="Log in"
        next={next}
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
      <div className="mt-4 flex justify-between text-sm text-muted">
        <Link href="/forgot-password" className="hover:text-primary">Forgot password?</Link>
        <Link href="/signup" className="hover:text-primary">Create account</Link>
      </div>
      <p className="mt-3 text-xs text-muted"><Link href="/master-login" className="hover:text-primary">Master login</Link> · <Link href="/" className="hover:text-primary">Home</Link></p>
    </AuthShell>
  );
}
