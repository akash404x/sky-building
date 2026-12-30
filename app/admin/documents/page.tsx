import { prisma } from "@/lib/prisma";
import { formatDateIST } from "@/lib/utils";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  const docs = await prisma.document.findMany({
    include: { tenant: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Private Document Vault
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Files are stored privately in Cloudflare R2 and served only through authenticated signed URLs.
        </p>
      </div>

      <BulkDeleteSection
        entityType="documents"
        allIds={docs.map((d) => d.id)}
        label="documents"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {docs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    No documents uploaded yet.
                  </td>
                </tr>
              ) : (
                docs.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3">
                      <BulkItemCheckbox id={d.id} />
                    </td>
                    <td className="px-4 py-3 font-medium">{d.title}</td>
                    <td className="px-4 py-3 text-xs">{d.category}</td>
                    <td className="px-4 py-3 text-xs">{d.tenant?.fullName ?? "Building"}</td>
                    <td className="px-4 py-3 text-xs">{formatDateIST(d.createdAt)}</td>
                    <td className="px-4 py-3 text-xs">
                      <a
                        href={`/api/documents/${d.id}`}
                        className="text-sky-600 dark:text-[#00BFFF] hover:underline"
                      >
                        Download
                      </a>
                    </td>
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
