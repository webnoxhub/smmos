import { CalendarClock, Clock, Send, Share2 } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import CountUp from "@/components/react-bits/CountUp";

export default async function Dashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug);
  const stats = [
    { label: "Scheduled", value: 0, icon: CalendarClock, color: "text-info" },
    { label: "Published", value: 0, icon: Send, color: "text-success" },
    { label: "Pending review", value: 0, icon: Clock, color: "text-warning" },
    { label: "Accounts", value: 0, icon: Share2, color: "text-primary" },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{workspace.name}</h1>
        <p className="text-sm text-muted">Overview of this workspace.</p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="transition hover:-translate-y-0.5 hover:shadow-md">
            <s.icon size={18} className={s.color} />
            <div className="mt-3 text-3xl font-semibold"><CountUp to={s.value} /></div>
            <div className="text-sm text-muted">{s.label}</div>
          </Card>
        ))}
      </div>
      <Card>
        <h2 className="font-semibold">AI insights</h2>
        <p className="mt-1 text-sm text-muted">Not enough data yet. Insights appear once real posts are published.</p>
      </Card>
    </div>
  );
}
