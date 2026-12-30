"use client";

import { useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, FileCheck2, Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";

interface BuildingOption {
  id: string;
  name: string;
}

interface ExistingCycle {
  buildingId: string;
  billingPeriod: string;
  status: string;
}

interface BillingPeriodCalendarProps {
  buildings: BuildingOption[];
  cycles: ExistingCycle[];
  defaultPeriod: string;
  action: (formData: FormData) => Promise<void>;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function normalizePeriod(period: string): string {
  const parts = period.split("-");
  if (parts.length !== 2) return period;
  const y = parts[0].trim();
  const m = String(Number(parts[1])).padStart(2, "0");
  return `${y}-${m}`;
}

function GenerateButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      <span>{pending ? "Generating..." : disabled ? "Bills Already Generated" : "Generate Draft Bills"}</span>
    </button>
  );
}

export function BillingPeriodCalendar({
  buildings,
  cycles,
  defaultPeriod,
  action,
}: BillingPeriodCalendarProps) {
  const [defaultYearStr, defaultMonthStr] = normalizePeriod(defaultPeriod).split("-");
  const [buildingId, setBuildingId] = useState(buildings[0]?.id ?? "");
  const [year, setYear] = useState(Number(defaultYearStr) || new Date().getFullYear());
  const [monthIndex, setMonthIndex] = useState(Math.max(0, (Number(defaultMonthStr) || 1) - 1));

  const selectedPeriod = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

  const statusByPeriod = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of cycles) {
      if (c.buildingId === buildingId) {
        map.set(normalizePeriod(c.billingPeriod), c.status);
      }
    }
    return map;
  }, [cycles, buildingId]);

  const selectedStatus = statusByPeriod.get(selectedPeriod);

  return (
    <form
      action={action}
      className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-5"
    >
      <input type="hidden" name="billingPeriod" value={selectedPeriod} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-sky-600 dark:text-[#00BFFF]" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Select Billing Month & Year
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Green months already have bills generated.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="sr-only" htmlFor="billing-building-select">
              Building
            </label>
            <select
              id="billing-building-select"
              name="buildingId"
              required
              value={buildingId}
              onChange={(e) => setBuildingId(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm font-medium"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-2 py-1.5">
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              aria-label="Previous year"
              className="rounded p-1 hover:bg-slate-200 dark:hover:bg-[#1E3355]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-14 text-center text-sm font-bold">{year}</span>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              aria-label="Next year"
              className="rounded p-1 hover:bg-slate-200 dark:hover:bg-[#1E3355]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 12-month calendar grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
        {MONTHS.map((label, idx) => {
          const periodKey = `${year}-${String(idx + 1).padStart(2, "0")}`;
          const cycleStatus = statusByPeriod.get(periodKey);
          const isGenerated = Boolean(cycleStatus);
          const isSelected = idx === monthIndex;

          return (
            <button
              key={periodKey}
              type="button"
              onClick={() => setMonthIndex(idx)}
              className={`relative flex flex-col items-start rounded-xl border p-3 text-left transition ${
                isSelected
                  ? "border-sky-500 dark:border-[#00BFFF] bg-sky-500/10 ring-2 ring-sky-500/30 dark:ring-[#00BFFF]/30"
                  : isGenerated
                  ? "border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-500"
                  : "border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] hover:border-sky-400"
              }`}
            >
              <div className="w-full flex items-center justify-between gap-1">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {label}
                </span>
                {isGenerated && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                )}
              </div>
              <span className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {periodKey}
              </span>
              {isGenerated ? (
                <span className="mt-1.5 inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {cycleStatus === "PUBLISHED" ? "Generated" : "Draft"}
                </span>
              ) : (
                <span className="mt-1.5 text-[10px] text-slate-400">
                  Not generated
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-[#1E3355] pt-4">
        <div className="text-xs">
          {selectedStatus ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
              <FileCheck2 className="h-4 w-4" />
              Bills are already generated for {MONTHS[monthIndex]} {year} ({selectedPeriod}) — Status: {selectedStatus}
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              Selected period:{" "}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {MONTHS[monthIndex]} {year} ({selectedPeriod})
              </span>
            </span>
          )}
        </div>

        <GenerateButton disabled={Boolean(selectedStatus)} />
      </div>
    </form>
  );
}
