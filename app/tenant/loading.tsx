export default function TenantLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 rounded-lg bg-slate-200 dark:bg-[#0B1736]" />
      <div className="h-32 rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]"
          />
        ))}
      </div>
    </div>
  );
}
