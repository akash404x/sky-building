"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Loader2,
  Zap,
} from "lucide-react";

interface MeterOption {
  id: string;
  meterNumber: string;
  roomNumber: string;
  tenantName?: string | null;
  currentReading: number;
  ratePaise: number;
}

interface ExistingReading {
  meterId: string;
  billingPeriod: string;
  approvalStatus: string;
}

interface ReadingsPeriodFormProps {
  meters: MeterOption[];
  existingReadings: ExistingReading[];
  defaultPeriod: string;
  action: (formData: FormData) => Promise<{ ok: boolean; message: string }>;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function normalizePeriod(period: string): string {
  const parts = period.split("-");
  if (parts.length !== 2) return period;
  return `${parts[0].trim()}-${String(Number(parts[1])).padStart(2, "0")}`;
}

export function ReadingsPeriodForm({
  meters,
  existingReadings,
  defaultPeriod,
  action,
}: ReadingsPeriodFormProps) {
  const router = useRouter();
  const [defaultYearStr, defaultMonthStr] = normalizePeriod(defaultPeriod).split("-");
  const [meterId, setMeterId] = useState(meters[0]?.id ?? "");
  const [year, setYear] = useState(Number(defaultYearStr) || new Date().getFullYear());
  const [monthIndex, setMonthIndex] = useState(Math.max(0, (Number(defaultMonthStr) || 1) - 1));
  const [currentInput, setCurrentInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const selectedPeriod = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  const selectedMeter = meters.find((m) => m.id === meterId);

  const recordedByPeriod = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of existingReadings) {
      if (r.meterId === meterId) {
        map.set(normalizePeriod(r.billingPeriod), r.approvalStatus);
      }
    }
    return map;
  }, [existingReadings, meterId]);

  const alreadyRecorded = recordedByPeriod.has(selectedPeriod);
  const parsedReading = currentInput === "" ? null : Number(currentInput);
  const estimatedUnits =
    selectedMeter && parsedReading !== null && !Number.isNaN(parsedReading)
      ? parsedReading - selectedMeter.currentReading
      : null;
  const estimatedAmount =
    selectedMeter && estimatedUnits !== null && estimatedUnits >= 0
      ? (estimatedUnits * selectedMeter.ratePaise) / 100
      : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedMeter || alreadyRecorded) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("meterId", meterId);
      fd.append("billingPeriod", selectedPeriod);
      fd.append("currentReading", currentInput);
      const res = await action(fd);
      setFeedback(res);
      if (res.ok) {
        setCurrentInput("");
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to save reading.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0B1736] p-5 shadow-sm space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Record Monthly Meter Reading
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Green months already have a reading saved for the selected meter.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-1">
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            aria-label="Previous year"
            className="rounded-lg p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1E3355] transition"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-12 text-center text-xs font-bold text-slate-900 dark:text-slate-50">
            {year}
          </span>
          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            aria-label="Next year"
            className="rounded-lg p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1E3355] transition"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Month Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        {MONTHS.map((label, idx) => {
          const periodKey = `${year}-${String(idx + 1).padStart(2, "0")}`;
          const status = recordedByPeriod.get(periodKey);
          const isRecorded = Boolean(status);
          const isSelected = idx === monthIndex;

          return (
            <button
              key={periodKey}
              type="button"
              onClick={() => {
                setMonthIndex(idx);
                setFeedback(null);
              }}
              className={`group flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                isSelected
                  ? "border-sky-500 dark:border-[#00BFFF] bg-sky-500/10 ring-2 ring-sky-500/25 dark:ring-[#00BFFF]/25 shadow-sm"
                  : isRecorded
                  ? "border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-500"
                  : "border-slate-200 dark:border-[#1E3355] bg-slate-50/70 dark:bg-[#06122D] hover:border-sky-400"
              }`}
            >
              <div>
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                  {label}
                </span>
                <span
                  className={`block text-[10px] font-medium ${
                    isRecorded
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400"
                  }`}
                >
                  {isRecorded ? "Saved" : "Pending"}
                </span>
              </div>
              {isRecorded ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    isSelected
                      ? "bg-sky-500 dark:bg-[#00BFFF]"
                      : "bg-slate-300 dark:bg-slate-700 group-hover:bg-sky-400"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Inputs Row */}
      <div className="grid gap-3 sm:grid-cols-12 items-end pt-1">
        <div className="sm:col-span-5">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Select Meter / Room
          </label>
          <div className="relative flex items-center">
            <Gauge className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <select
              value={meterId}
              onChange={(e) => {
                setMeterId(e.target.value);
                setFeedback(null);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-9 pr-3 py-2 text-sm font-medium"
            >
              {meters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.meterNumber} • Room {m.roomNumber}
                  {m.tenantName ? ` — ${m.tenantName}` : " (Vacant)"} (Prev: {m.currentReading})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Current Reading (kWh) {selectedMeter ? `• Prev: ${selectedMeter.currentReading}` : ""}
          </label>
          <input
            type="number"
            min={selectedMeter?.currentReading ?? 0}
            required
            disabled={alreadyRecorded}
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            placeholder={
              alreadyRecorded
                ? "Already recorded for this month"
                : `Enter >= ${selectedMeter?.currentReading ?? 0}`
            }
            className="w-full rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={submitting || alreadyRecorded || !selectedMeter}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                {alreadyRecorded ? "Already Saved" : "Save Reading"}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Calculation Preview */}
      {!alreadyRecorded && estimatedUnits !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3.5 py-2 text-xs">
          <span className="text-slate-500">
            Selected month: <strong className="text-slate-800 dark:text-slate-100">{MONTHS[monthIndex]} {year}</strong>
          </span>
          {estimatedUnits >= 0 ? (
            <span className="font-semibold text-sky-600 dark:text-[#00BFFF]">
              {estimatedUnits} units × ₹{((selectedMeter?.ratePaise ?? 0) / 100).toFixed(2)} = ₹
              {estimatedAmount?.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </span>
          ) : (
            <span className="font-semibold text-red-500">
              Reading cannot be lower than previous ({selectedMeter?.currentReading})
            </span>
          )}
        </div>
      )}

      {/* Inline Feedback */}
      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            feedback.ok
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </form>
  );
}
