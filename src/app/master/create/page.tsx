import { requireMaster } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { CreateWorkspaceForm } from "@/components/create-workspace-form";

export default async function CreatePage() {
  await requireMaster();
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h2 className="text-lg font-medium">New workspace</h2>
        <p className="text-sm text-muted">Create a workspace for a business. Add the client&apos;s email and we send them a link that makes them the owner.</p>
      </div>
      <Card><CreateWorkspaceForm /></Card>
    </div>
  );
}
