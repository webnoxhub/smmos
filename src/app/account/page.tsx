import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { ActionForm } from "@/components/action-form";
import { changePassword, updateName } from "./actions";

export default async function AccountPage() {
  const profile = await getProfile();
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 p-4 sm:p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My account</h1>
        <Link href="/workspaces" className="text-sm text-primary">Back to workspaces</Link>
      </div>
      <Card>
        <h2 className="mb-3 font-medium">Profile</h2>
        <ActionForm action={updateName} success="Name saved" className="space-y-3">
          <div><Label>Email</Label><Input value={profile.email} disabled readOnly /></div>
          <div><Label htmlFor="full_name">Full name</Label><Input id="full_name" name="full_name" defaultValue={profile.full_name ?? ""} /></div>
          <Button type="submit">Save</Button>
        </ActionForm>
      </Card>
      <Card>
        <h2 className="mb-3 font-medium">Change password</h2>
        <ActionForm action={changePassword} success="Password changed" className="space-y-3">
          <div><Label htmlFor="password">New password</Label><Input id="password" name="password" type="password" autoComplete="new-password" required /></div>
          <div><Label htmlFor="confirm">Repeat password</Label><Input id="confirm" name="confirm" type="password" autoComplete="new-password" required /></div>
          <Button type="submit">Change password</Button>
        </ActionForm>
      </Card>
    </main>
  );
}
