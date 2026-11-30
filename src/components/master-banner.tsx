import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";

export async function MasterBanner() {
  const p = await getProfile();
  if (!p.is_master) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications").select("id,title,body")
    .eq("user_id", p.id).eq("severity", "critical").is("read_at", null)
    .order("created_at", { ascending: false }).limit(3);
  if (!data?.length) return null;
  return (
    <div className="bg-danger px-4 py-2.5 text-sm text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <ShieldAlert size={16} />
        <span className="flex-1">{data[0].title}: {data[0].body}{data.length > 1 ? ` (+${data.length - 1} more)` : ""}</span>
        <Link href="/master/security" className="font-medium underline">Open Security</Link>
      </div>
    </div>
  );
}
