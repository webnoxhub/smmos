"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { FormState } from "@/app/(auth)/actions";

export type Field = { name: string; label: string; type?: string; autoComplete?: string };

export function AuthForm({
  action, fields, submit, next,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
  next?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {fields.map((f) => (
        <div key={f.name}>
          <Label htmlFor={f.name}>{f.label}</Label>
          <Input id={f.name} name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required />
        </div>
      ))}
      {state.error && <p className="rounded-lg bg-danger/10 p-2.5 text-sm text-danger">{state.error}</p>}
      {state.message && <p className="rounded-lg bg-success/10 p-2.5 text-sm text-success">{state.message}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Please wait..." : submit}</Button>
    </form>
  );
}
