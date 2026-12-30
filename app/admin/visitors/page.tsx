import { prisma } from "@/lib/prisma";
import { formatDateIST } from "@/lib/utils";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminVisitorsPage() {
  const visitors = await prisma.visitor.findMany({
    include: { tenant: true, room: true },
    orderBy: { visitDate: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Visitor Log
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Resident-submitted visitor requests and check-in status.
        </p>
      </div>

      <BulkDeleteSection
        entityType="visitors"
        allIds={visitors.map((v) => v.id)}
        label="visitors"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Visitor</th>
                <th className="px-4 py-3">Visiting</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Purpose</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {visitors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    No visitor entries recorded.
                  </td>
                </tr>
              ) : (
                visitors.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3">
                      <BulkItemCheckbox id={v.id} />
                    </td>
                    <td className="px-4 py-3 font-medium">{v.visitorName}</td>
                    <td className="px-4 py-3 text-xs">
                      {v.tenant.fullName} (Room {v.room.roomNumber})
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {formatDateIST(v.visitDate)} • {v.expectedTime}
                    </td>
                    <td className="px-4 py-3 text-xs">{v.purpose}</td>
                    <td className="px-4 py-3 text-xs">{v.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </BulkDeleteSection>
    </div>
  );
}
