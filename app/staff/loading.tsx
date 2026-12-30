import { Loader2 } from "lucide-react";

export default function StaffLoading() {
  return (
    <div className="space-y-6">
      <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-600 dark:text-[#00BFFF]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading...
      </div>
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded-lg bg-slate-200 dark:bg-[#0B1736]" />
        <div className="h-28 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]" />
        <div className="h-44 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]" />
      </div>
    </div>
  );
}
