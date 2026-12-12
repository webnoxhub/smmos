import { headers } from "next/headers";
import { requireWorkspace } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { TimezoneForm } from "@/components/timezone-form";
import { ActionForm } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { updateWorkspace } from "./actions";

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug, ["owner", "admin"]);
  const host = (await headers()).get("host") ?? "";
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Card>
        <h2 className="mb-3 font-medium">Workspace</h2>
        <ActionForm action={updateWorkspace.bind(null, slug)} success="Workspace saved" className="space-y-4">
          <div><Label htmlFor="name">Name</Label><Input id="name" name="name" defaultValue={workspace.name} className="sm:max-w-sm" /></div>
          <div>
            <Label htmlFor="slug">Workspace address</Label>
            <Input id="slug" name="slug" defaultValue={workspace.slug} maxLength={30} className="sm:max-w-sm" />
            <p className="mt-1 text-xs text-muted">Your team opens the workspace at this address, for example {host}/{workspace.slug}. Small letters, numbers and hyphens. If you change it, share the new address with your team.</p>
          </div>
          <Button type="submit">Save</Button>
        </ActionForm>
      </Card>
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
