import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";
import { resetPassword } from "../actions";

export default function ResetPage() {
  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters.">
      <AuthForm action={resetPassword} submit="Save password" fields={[{ name: "password", label: "New password", type: "password", autoComplete: "new-password" }]} />
    </AuthShell>
  );
}
