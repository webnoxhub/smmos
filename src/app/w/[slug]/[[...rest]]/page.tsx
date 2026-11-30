import { redirect } from "next/navigation";

// Old links like /w/my-workspace/content now live at /my-workspace/content.
export default async function OldLink({ params }: { params: Promise<{ slug: string; rest?: string[] }> }) {
  const { slug, rest } = await params;
  redirect(`/${slug}${rest?.length ? `/${rest.join("/")}` : ""}`);
}
