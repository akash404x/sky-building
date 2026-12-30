import Link from "next/link";
import { KeyRound, Plus, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";
import {
  cancelUserPasswordResetAction,
  enableUserPasswordResetAction,
} from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminTenantsPage() {
  const tenants = await prisma.tenant.findMany({
    include: {
      user: {
        select: {
          id: true,
          email: true,
          passwordResetAllowed: true,
        },
      },
      tenancies: {
        where: { status: "ACTIVE" },
        include: { room: true },
      },
      bills: {
        where: { balancePaise: { gt: 0 }, status: { not: "CANCELLED" } },
        select: { balancePaise: true },
      },
    },
    orderBy: { tenantCode: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Tenant Directory
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Add, view, reset passwords, or password-protected bulk remove resident profiles.
          </p>
        </div>
        <Link
          href="/admin/tenants/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
        >
          <Plus className="h-4 w-4" />
          New Tenant
        </Link>
      </div>

      <BulkDeleteSection
        entityType="tenants"
        allIds={tenants.map((t) => t.id)}
        label="tenants"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Login / Contact</th>
                <th className="px-4 py-3">Outstanding</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Password Reset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {tenants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                    No tenants added yet. Click &ldquo;New Tenant&rdquo; to onboard a resident.
                  </td>
                </tr>
              ) : (
                tenants.map((t) => {
                  const room = t.tenancies[0]?.room;
                  const outstanding = t.bills.reduce((s, b) => s + b.balancePaise, 0);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-[#06122D]/60">
                      <td className="px-4 py-3">
                        <BulkItemCheckbox id={t.id} />
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/tenants/${t.id}`}
                          className="font-semibold text-sky-600 dark:text-[#00BFFF] hover:underline"
                        >
                          {t.fullName}
                        </Link>
                        <span className="block text-[11px] font-mono text-slate-500">
                          {t.tenantCode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        {room ? `Room ${room.roomNumber}` : "Unassigned"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        <span className="block font-mono text-slate-700 dark:text-slate-300">
                          {t.user?.email ?? "—"}
                        </span>
                        {t.mobile || "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-amber-500">
                        {formatINR(outstanding)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-500">
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {t.user ? (
                          t.user.passwordResetAllowed ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
                                Reset Active
                              </span>
                              <form action={cancelUserPasswordResetAction.bind(null, t.user.id)}>
                                <SubmitButton
                                  title="Cancel reset"
                                  className="rounded-md border border-slate-300 dark:border-[#1E3355] p-1 text-slate-500 hover:text-red-500"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </SubmitButton>
                              </form>
                            </div>
                          ) : (
                            <form action={enableUserPasswordResetAction.bind(null, t.user.id)}>
                              <SubmitButton
                                pendingText="Enabling..."
                                className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                Reset Password
                              </SubmitButton>
                            </form>
                          )
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </BulkDeleteSection>
    </div>
  );
}
