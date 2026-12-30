import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatDateIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantDocumentsPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const docs = await prisma.document.findMany({
    where: { tenantId: user.tenantId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        My Documents
      </h1>
      {docs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center text-sm text-slate-500">
          No private documents uploaded yet.
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((d) => (
            <div
              key={d.id}
              className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4 flex justify-between items-center"
            >
              <div>
                <p className="font-semibold text-sm">{d.title}</p>
                <p className="text-xs text-slate-500">
                  {d.category} • {formatDateIST(d.createdAt)}
                </p>
              </div>
              <a
                href={`/api/documents/${d.id}`}
                className="text-xs font-semibold text-sky-600 dark:text-[#00BFFF] hover:underline"
              >
                Download
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
