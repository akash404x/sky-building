import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function TenantProfilePage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">My Profile</h1>
      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-3 text-sm">
        <p><span className="text-slate-500">Tenant ID:</span> <span className="font-mono">{tenant?.tenantCode}</span></p>
        <p><span className="text-slate-500">Name:</span> {tenant?.fullName}</p>
        <p><span className="text-slate-500">Mobile:</span> {tenant?.mobile}</p>
        <p><span className="text-slate-500">Email:</span> {tenant?.email}</p>
        <p><span className="text-slate-500">Occupation:</span> {tenant?.occupation || "—"}</p>
      </div>
    </div>
  );
}
