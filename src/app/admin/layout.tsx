import Link from "next/link";
import { requireMaster } from "@/lib/auth";
import { AdminTabs } from "@/components/admin-tabs";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireMaster();
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 p-4 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Master</h1>
        <Link href="/workspaces" className="text-sm text-primary">Back to workspaces</Link>
      </div>
      <AdminTabs />
      {children}
    </main>
  );
}
