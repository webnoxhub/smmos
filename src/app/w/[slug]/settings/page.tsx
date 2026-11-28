import { requireWorkspace } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { TimezoneForm } from "@/components/timezone-form";

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug, ["owner", "admin"]);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Card className="space-y-3">
        <div>
          <h2 className="font-medium">Timezone</h2>
          <p className="text-sm text-muted">Post times, the calendar and the dashboard use this timezone. Posts already scheduled keep their exact moment and just show in the new timezone, so edit and save them again if the time looks wrong.</p>
        </div>
        <TimezoneForm slug={slug} current={workspace.timezone} />
      </Card>
    </div>
  );
}
