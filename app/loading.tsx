import { Loader2 } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 py-16">
      <Loader2 className="h-8 w-8 animate-spin text-sky-600 dark:text-[#00BFFF]" />
      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
        Loading...
      </p>
    </div>
  );
}
