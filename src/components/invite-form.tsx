"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyButton } from "@/components/copy-button";
import { inviteMember, type InviteState } from "@/app/[slug]/(settings)/team/actions";

export function InviteForm({ slug, roles }: { slug: string; roles: string[] }) {
  const [state, action, pending] = useActionState(inviteMember.bind(null, slug), {} as InviteState);
  return (
    <div className="space-y-3">
      <form action={action} className="flex flex-col gap-2 sm:flex-row">
        <Input name="email" type="email" placeholder="email@example.com" required className="sm:max-w-xs" />
        <select name="role" defaultValue="editor" className="h-9 rounded-xl border border-border bg-card px-2 text-sm">
          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <Button type="submit" disabled={pending}>{pending ? "Creating..." : "Create invite"}</Button>
      </form>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      {state.path && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-success/10 p-3 text-sm">
          <span className="text-success">{state.emailed ? `Email sent to ${state.email}. ` : "Invite ready. "}{state.emailed ? "You can also copy the link." : `${state.note ? state.note + " " : ""}Copy the link and send it yourself. It is shown only once.`}</span>
          <CopyButton path={state.path} />
        </div>
      )}
    </div>
  );
}
