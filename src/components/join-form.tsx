"use client";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { submitJoinRequest, type JoinState } from "@/app/home-actions";

export function JoinForm() {
  const [state, action, pending] = useActionState(submitJoinRequest, {} as JoinState);
  if (state.done) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <CheckCircle2 size={40} className="text-success" />
        <div className="text-lg font-semibold">Thank you</div>
        <p className="max-w-sm text-sm text-muted">We got your request and will contact you on your email soon.</p>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="jn">Your name</Label><Input id="jn" name="name" required autoComplete="name" /></div>
      <div><Label htmlFor="je">Email</Label><Input id="je" name="email" type="email" required autoComplete="email" /></div>
      <div className="sm:col-span-2"><Label htmlFor="jb">Business name (optional)</Label><Input id="jb" name="business" /></div>
      <div className="sm:col-span-2">
        <Label htmlFor="jm">What do you want to manage? (optional)</Label>
        <textarea id="jm" name="message" rows={3} placeholder="For example: 3 Instagram pages and a Facebook page for my shop"
          className="w-full rounded-xl border border-border bg-card p-3 text-sm outline-none placeholder:text-muted focus:ring-2 focus:ring-primary/40" />
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {state.error && <p className="text-sm text-danger sm:col-span-2">{state.error}</p>}
      <div className="sm:col-span-2"><Button type="submit" className="h-11 w-full sm:w-auto sm:px-8" disabled={pending}>Send request</Button></div>
    </form>
  );
}
