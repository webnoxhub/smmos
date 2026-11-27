import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import { forgotPassword } from "../actions";

export default function ForgotPage() {
  return (
    <AuthShell title="Reset password" subtitle="We will email you a reset link.">
      <AuthForm action={forgotPassword} submit="Send link" fields={[{ name: "email", label: "Email", type: "email" }]} />
      <p className="mt-4 text-sm"><Link href="/login" className="text-primary">Back to login</Link></p>
    </AuthShell>
  );
}
