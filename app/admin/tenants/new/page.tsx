import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createTenantAndAssignAction } from "@/app/admin/actions";
import { NewTenantForm } from "@/components/admin/NewTenantForm";

export const dynamic = "force-dynamic";

export default async function NewTenantPage() {
  const vacantRooms = await prisma.room.findMany({
    where: { status: { in: ["VACANT", "RESERVED"] }, isArchived: false },
    include: { floor: true },
    orderBy: { roomNumber: "asc" },
  });

  async function submitTenant(formData: FormData) {
    "use server";
    await createTenantAndAssignAction(formData);
    redirect("/admin/tenants");
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/admin/tenants" className="text-xs text-sky-600 dark:text-[#00BFFF] hover:underline">
          ← Back to Tenants
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
          Onboard New Tenant
        </h1>
        <p className="text-sm text-slate-500">
          Generate a login ID and temporary password for the tenant and assign a vacant room.
        </p>
      </div>

      {vacantRooms.length === 0 ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-500">
          No vacant rooms are available. Add a new room first before onboarding a tenant.
        </div>
      ) : (
        <NewTenantForm vacantRooms={vacantRooms} action={submitTenant} />
      )}
    </div>
  );
}
