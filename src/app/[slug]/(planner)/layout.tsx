import { SectionTabs } from "@/components/section-tabs";

export default async function PlannerLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = `/${slug}`;
  return (
    <>
      <SectionTabs
        hideOn={[/\/content\/new$/, /\/content\/[0-9a-f-]{36}$/]}
        tabs={[
          { label: "Calendar", href: `${b}/calendar` },
          { label: "Posts", href: `${b}/content`, match: [`${b}/content`] },
          { label: "Publishing", href: `${b}/publishing` },
          { label: "Campaigns", href: `${b}/campaigns` },
        ]}
      />
      {children}
    </>
  );
}
