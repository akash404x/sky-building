export default function PortalLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-[#0B1736]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]"
          />
        ))}
      </div>
      <div className="h-64 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]" />
    </div>
  );
}
