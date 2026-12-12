import Link from "next/link";
import { ArrowRight, Check, Plus, Sparkles } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlatformIcon } from "@/components/platform-icon";
import CountUp from "@/components/react-bits/CountUp";
import { PLATFORMS, STATUS } from "@/lib/platforms";

export default async function Home({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role } = await requireWorkspace(slug);
  const supabase = await createClient();
  const head = { count: "exact" as const, head: true };
  const mine = () => supabase.from("content_items").select("id", head).eq("workspace_id", workspace.id);
  const [scheduled, published, review, total, members, accountsRes, upcoming] = await Promise.all([
    mine().eq("status", "scheduled"), mine().eq("status", "published"), mine().eq("status", "pending_review"), mine(),
    supabase.from("workspace_members").select("user_id", head).eq("workspace_id", workspace.id),
    supabase.from("social_accounts").select("id,platform,display_name,status").eq("workspace_id", workspace.id),
    supabase.from("content_items").select("id,title,status,scheduled_at,content_variants(platform)").eq("workspace_id", workspace.id).gte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(5),
  ]);
  const accounts = accountsRes.data ?? [];
  const canEdit = ["owner", "admin", "editor"].includes(role);
  const canManage = role === "owner" || role === "admin";
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: workspace.timezone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const steps = [
    { done: accounts.length > 0, title: "Connect an account", text: "Link Facebook, Instagram or LinkedIn in one click.", href: `/${slug}/accounts`, show: canManage },
    { done: (total.count ?? 0) > 0, title: "Create your first post", text: "Write once and post to all your accounts.", href: `/${slug}/content/new`, show: canEdit },
    { done: (members.count ?? 0) > 1, title: "Invite your team", text: "Add people and give each the right role.", href: `/${slug}/team`, show: canManage },
  ].filter((s) => s.show);
  const allDone = steps.every((s) => s.done);

  const stats = [
    { label: "Scheduled", value: scheduled.count ?? 0, dot: "bg-info", href: `/${slug}/calendar` },
    { label: "Published", value: published.count ?? 0, dot: "bg-success", href: `/${slug}/content?s=published` },
    { label: "Needs review", value: review.count ?? 0, dot: "bg-warning", href: `/${slug}/content?s=pending_review` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Home</h1>
        <p className="text-sm text-muted">What is happening in {workspace.name}.</p>
      </div>

      {!allDone && steps.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div className="bg-gradient-to-r from-indigo-500/10 to-violet-500/10 px-5 py-4">
            <h2 className="font-semibold">Get started</h2>
            <p className="text-sm text-muted">{steps.filter((s) => s.done).length} of {steps.length} done</p>
          </div>
          <ul className="divide-y divide-border">
            {steps.map((s) => (
              <li key={s.title}>
                <Link href={s.href} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-border/30">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs ${s.done ? "border-success bg-success text-white" : "border-border text-muted"}`}>{s.done ? <Check size={15} strokeWidth={3} /> : null}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-medium ${s.done ? "text-muted line-through" : ""}`}>{s.title}</span>
                    <span className="block text-xs text-muted">{s.text}</span>
                  </span>
                  {!s.done && <ArrowRight size={16} className="text-muted" />}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="h-full p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
              <div className="flex items-center gap-2 text-xs text-muted sm:text-sm"><span className={`h-2 w-2 rounded-full ${s.dot}`} />{s.label}</div>
              <div className="mt-1.5 text-3xl font-semibold"><CountUp to={s.value} /></div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Coming up</h2>
            <Link href={`/${slug}/calendar`} className="text-sm text-primary hover:underline">Open planner</Link>
          </div>
          {!upcoming.data?.length ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-muted">Nothing scheduled yet.</p>
              {canEdit && <Link href={`/${slug}/content/new`}><Button type="button"><Plus size={16} /> Create post</Button></Link>}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {upcoming.data.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <div className="flex -space-x-1.5">
                    {[...new Set((p.content_variants as { platform: string }[]).map((v) => v.platform))].slice(0, 3).map((pl) => <PlatformIcon key={pl} platform={pl} size={26} className="ring-2 ring-card" />)}
                  </div>
                  <div className="min-w-0 flex-1">
                    {canEdit ? <Link href={`/${slug}/content/${p.id}`} className="block truncate text-sm font-medium hover:text-primary">{p.title}</Link> : <span className="block truncate text-sm font-medium">{p.title}</span>}
                    <span className="text-xs text-muted">{fmt.format(new Date(p.scheduled_at!))}</span>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${STATUS[p.status]?.cls}`}>{STATUS[p.status]?.label}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Your accounts</h2>
              <Link href={`/${slug}/accounts`} className="text-sm text-primary hover:underline">Manage</Link>
            </div>
            {!accounts.length ? (
              <p className="text-sm text-muted">No account yet. {canManage ? <Link href={`/${slug}/accounts`} className="text-primary hover:underline">Connect one</Link> : "Ask an admin to connect one."}</p>
            ) : (
              <ul className="space-y-2.5">
                {accounts.map((a) => (
                  <li key={a.id} className="flex items-center gap-2.5 text-sm">
                    <PlatformIcon platform={a.platform} size={28} />
                    <span className="min-w-0 flex-1 truncate">{a.display_name}</span>
                    <span className={`h-2 w-2 rounded-full ${a.status === "connected" ? "bg-success" : a.status === "reconnect_required" ? "bg-danger" : "bg-muted"}`} title={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {canEdit && (
            <Link href={`/${slug}/ai`}>
              <Card className="flex items-center gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500"><Sparkles size={19} /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-medium">Write with AI</span><span className="block text-xs text-muted">Captions, hashtags and post check</span></span>
                <ArrowRight size={16} className="text-muted" />
              </Card>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
