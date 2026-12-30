import { KeyRound, ShieldCheck, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  cancelUserPasswordResetAction,
  enableUserPasswordResetAction,
} from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const [currentSession, admins, staff] = await Promise.all([
    getSessionUser(),
    prisma.user.findMany({
      where: { role: { in: ["SUPER_ADMIN", "ADMIN"] } },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        twoFactorEnabled: true,
        passwordResetAllowed: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.staffProfile.findMany({
      include: { user: true, assignedBuilding: true },
    }),
  ]);

  return (
    <div className="space-y-8">
      {/* Admin Accounts Section */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Admins & Staff
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage admin password resets (one admin can unlock password reset for another) and staff accounts.
          </p>
        </div>

        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Admin Accounts ({admins.length})
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {admins.map((a) => (
            <div
              key={a.id}
              className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-[#00BFFF]" />
                    <h3 className="font-semibold text-slate-900 dark:text-slate-50">
                      {a.fullName}
                      {currentSession?.id === a.id && (
                        <span className="ml-1.5 text-[11px] font-normal text-slate-500">(You)</span>
                      )}
                    </h3>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-500">{a.email}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-md bg-sky-500/10 px-2 py-0.5 text-sky-600 dark:text-[#00BFFF] font-medium">
                      {a.role.replace("_", " ")}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-medium ${
                        a.twoFactorEnabled
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-slate-500/10 text-slate-400"
                      }`}
                    >
                      2FA: {a.twoFactorEnabled ? "ON" : "OFF"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-[#1E3355] flex items-center justify-between gap-2">
                {a.passwordResetAllowed ? (
                  <>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-500">
                      Reset Enabled — Next login will ask for new password
                    </span>
                    <form action={cancelUserPasswordResetAction.bind(null, a.id)}>
                      <SubmitButton
                        pendingText="Cancelling..."
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-[#1E3355] px-2.5 py-1 text-xs text-slate-500 hover:text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </SubmitButton>
                    </form>
                  </>
                ) : (
                  <form action={enableUserPasswordResetAction.bind(null, a.id)}>
                    <SubmitButton
                      pendingText="Enabling..."
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Allow Password Reset
                    </SubmitButton>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Building Staff Section */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Building Staff ({staff.length})
        </h2>
        {staff.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 text-center text-xs text-slate-500">
            No building staff accounts added yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {staff.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
              >
                <p className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">{s.staffCode}</p>
                <h3 className="mt-1 font-semibold text-slate-900 dark:text-slate-50">
                  {s.user.fullName}
                </h3>
                <p className="text-xs text-slate-500">{s.designation}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-emerald-500">
                    Readings: {s.canEnterReadings ? "Allowed" : "Denied"}
                  </span>
                  <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-emerald-500">
                    Maintenance: {s.canManageMaintenance ? "Allowed" : "Denied"}
                  </span>
                  <span className="rounded-md bg-slate-500/10 px-2 py-0.5 text-slate-400">
                    Financials: {s.canViewFinancials ? "Allowed" : "Blocked"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
