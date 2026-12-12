import { requireWorkspace } from "@/lib/auth";
import { SectionTabs, type Tab } from "@/components/section-tabs";

export default async function SettingsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { role } = await requireWorkspace(slug);
  const admin = role === "owner" || role === "admin";
  const b = `/${slug}`;
  const tabs: Tab[] = [
    ...(admin ? [{ label: "General", href: `${b}/settings` }] : []),
    { label: "Team", href: `${b}/team` },
    ...(admin ? [{ label: "Activity", href: `${b}/audit` }] : []),
  ];
  return (
    <>
      <SectionTabs tabs={tabs} />
      {children}
    </>
  );
}
