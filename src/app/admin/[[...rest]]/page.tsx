import { redirect } from "next/navigation";
import { requireMaster } from "@/lib/auth";

// The old /admin address. Only the master gets sent on to the new place, everyone else sees a 404.
export default async function OldAdmin() {
  await requireMaster();
  redirect("/master");
}
