import { Download } from "lucide-react";

export default function AdminReportsPage() {
  const reports = [
    {
      title: "Monthly Bills & Outstanding Report",
      desc: "All tenant bills, rent, electricity charges, paid amounts, and remaining balances.",
      type: "bills",
    },
    {
      title: "Payments & Collection Report",
      desc: "Captured online and offline payments with methods and timestamps.",
      type: "payments",
    },
    {
      title: "Building Expenses Report",
      desc: "Itemized building expenses by category and vendor.",
      type: "expenses",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Financial Reports & Exports
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Export verified financial records in Excel (.xlsx) or CSV format.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {reports.map((r) => (
          <div
            key={r.type}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 flex flex-col justify-between"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {r.title}
              </h2>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{r.desc}</p>
            </div>
            <div className="mt-6 flex gap-2.5">
              <a
                href={`/api/reports/export?type=${r.type}&format=xlsx`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950"
              >
                <Download className="h-3.5 w-3.5" />
                Excel
              </a>
              <a
                href={`/api/reports/export?type=${r.type}&format=csv`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3355] px-3.5 py-2 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
