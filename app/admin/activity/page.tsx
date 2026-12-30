import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const logs = await prisma.auditLog.findMany({
    include: { actor: { select: { fullName: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 80,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Activity & Security Audit Logs
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tracks logins, billing, payments, unauthorized access attempts, and configuration changes.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{l.action}</td>
                <td className="px-4 py-3 text-xs">{l.entityType}</td>
                <td className="px-4 py-3 text-xs">{l.actor?.fullName ?? "System"}</td>
                <td className="px-4 py-3 text-xs">{l.actorRole ?? "—"}</td>
                <td className="px-4 py-3 text-xs">{formatDateTimeIST(l.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
