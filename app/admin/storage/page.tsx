import { redirect } from "next/navigation";
import { getSessionUser, isAdminRole } from "@/lib/auth";
import { StorageMonitorClient } from "@/components/admin/StorageMonitorClient";

export const dynamic = "force-dynamic";

export default async function AdminStoragePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isAdminRole(user.role)) redirect("/unauthorized");

  return <StorageMonitorClient />;
}
