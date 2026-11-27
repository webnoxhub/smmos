import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";

async function accept(token: string) {
  "use server";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error) redirect(`/invite/${token}?error=${encodeURIComponent(error.message)}`);
  redirect(`/w/${data}`);
}

export default async function InvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params;
  const { error } = await searchParams;
  const user = await requireUser();
  return (
    <AuthShell title="Join workspace" subtitle={`You are logged in as ${user.email}.`}>
      {error && <p className="mb-3 rounded-lg bg-danger/10 p-2.5 text-sm text-danger">{error}</p>}
      <form action={accept.bind(null, token)}>
        <Button className="w-full">Accept invite</Button>
      </form>
    </AuthShell>
  );
}
