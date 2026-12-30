"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  QrCode,
  Send,
  Sparkles,
} from "lucide-react";

interface BuildingOption {
  id: string;
  name: string;
}

interface ExistingCycle {
  buildingId: string;
  billingPeriod: string;
  status: string;
}

interface PeriodBillStat {
  buildingId: string;
  billingPeriod: string;
  status: string;
  balancePaise: number;
  hasQr: boolean;
}

interface BillingPeriodCalendarProps {
  buildings: BuildingOption[];
  cycles: ExistingCycle[];
  bills: PeriodBillStat[];
  defaultPeriod: string;
  action: (formData: FormData) => Promise<{ ok: boolean; message: string }>;
  onPublish: (billingPeriod: string) => Promise<{ ok: boolean; message: string }>;
  onUnpublish: (billingPeriod: string) => Promise<{ ok: boolean; message: string }>;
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

export function BillingPeriodCalendar({
  buildings,
  bills,
  defaultPeriod,
  action,
  onPublish,
  onUnpublish,
}: BillingPeriodCalendarProps) {
  const router = useRouter();
  const [defaultYearStr, defaultMonthStr] = normalizePeriod(defaultPeriod).split("-");
  const [buildingId, setBuildingId] = useState(
    buildings.length > 1 ? "ALL" : (buildings[0]?.id ?? "ALL")
  );
  const [year, setYear] = useState(Number(defaultYearStr) || new Date().getFullYear());
  const [monthIndex, setMonthIndex] = useState(Math.max(0, (Number(defaultMonthStr) || 1) - 1));
  const [submitting, setSubmitting] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const selectedPeriod = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

  // Summarize real bills per month (ignores empty 0-bill draft cycles)
  const billMetaByPeriod = useMemo(() => {
    const map = new Map<
      string,
      { total: number; draftCount: number; publishedCount: number; missingQrCount: number }
    >();
    for (const b of bills) {
      if (buildingId !== "ALL" && b.buildingId !== buildingId) continue;
      const key = normalizePeriod(b.billingPeriod);
      const curr = map.get(key) ?? {
        total: 0,
        draftCount: 0,
        publishedCount: 0,
        missingQrCount: 0,
      };
      curr.total += 1;
      if (b.status === "DRAFT") {
        curr.draftCount += 1;
        if (b.balancePaise > 0 && !b.hasQr) {
          curr.missingQrCount += 1;
        }
      } else if (b.status !== "CANCELLED") {
        curr.publishedCount += 1;
      }
      map.set(key, curr);
    }
    return map;
  }, [bills, buildingId]);

  const selectedMeta = billMetaByPeriod.get(selectedPeriod);
  const selectedAllPublished =
    Boolean(selectedMeta) &&
    (selectedMeta?.draftCount ?? 0) === 0 &&
    (selectedMeta?.publishedCount ?? 0) > 0;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("buildingId", buildingId);
      fd.append("billingPeriod", selectedPeriod);
      const res = await action(fd);
      setFeedback(res);
      if (res.ok) router.refresh();
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Could not generate draft bills.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePublish(periodKey: string) {
    if (busyAction) return;
    setBusyAction(`pub:${periodKey}`);
    setFeedback(null);
    try {
      const res = await onPublish(periodKey);
      setFeedback(res);
      if (res.ok) router.refresh();
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to publish bills.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleMakePending(periodKey: string) {
    if (busyAction) return;
    setBusyAction(`unpub:${periodKey}`);
    setFeedback(null);
    try {
      const res = await onUnpublish(periodKey);
      setFeedback(res);
      if (res.ok) router.refresh();
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to move back to pending.",
      });
    } finally {
      setBusyAction(null);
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
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-[#00BFFF]">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              Billing Month & Year Calendar
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Generate, publish (QR required), or move published months back to pending right here.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Building2 className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
            <select
              name="buildingId"
              value={buildingId}
              onChange={(e) => {
                setBuildingId(e.target.value);
                setFeedback(null);
              }}
              className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-8 pr-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              {buildings.length > 1 && (
                <option value="ALL">All Buildings ({buildings.length})</option>
              )}
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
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
      </div>

      {/* Compact Month Grid — Everything Inside the Calendar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
        {MONTHS.map((label, idx) => {
          const periodKey = `${year}-${String(idx + 1).padStart(2, "0")}`;
          const meta = billMetaByPeriod.get(periodKey);
          const isSelected = idx === monthIndex;
          const hasDrafts = (meta?.draftCount ?? 0) > 0;
          const isPublished =
            !hasDrafts && (meta?.publishedCount ?? 0) > 0;
          const missingQr = meta?.missingQrCount ?? 0;

          return (
            <div
              key={periodKey}
              className={`flex flex-col rounded-xl border transition-all ${
                isSelected
                  ? "border-sky-500 dark:border-[#00BFFF] bg-sky-500/10 ring-2 ring-sky-500/25 dark:ring-[#00BFFF]/25 shadow-sm"
                  : isPublished
                  ? "border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-500"
                  : hasDrafts
                  ? "border-amber-500/40 bg-amber-500/10 hover:border-amber-500"
                  : "border-slate-200 dark:border-[#1E3355] bg-slate-50/70 dark:bg-[#06122D] hover:border-sky-400"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setMonthIndex(idx);
                  setFeedback(null);
                }}
                className="group flex w-full items-center justify-between px-3 py-2 text-left"
              >
                <div>
                  <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                    {label}
                  </span>
                  <span
                    className={`block text-[10px] font-medium ${
                      isPublished
                        ? "text-emerald-600 dark:text-emerald-400"
                        : hasDrafts
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-slate-400"
                    }`}
                  >
                    {isPublished
                      ? `Published (${meta?.publishedCount})`
                      : hasDrafts
                      ? `Draft (${meta?.draftCount})`
                      : "Pending"}
                  </span>
                </div>
                {isPublished ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                ) : (
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      isSelected
                        ? "bg-sky-500 dark:bg-[#00BFFF]"
                        : hasDrafts
                        ? "bg-amber-500"
                        : "bg-slate-300 dark:bg-slate-700 group-hover:bg-sky-400"
                    }`}
                  />
                )}
              </button>

              {hasDrafts && (
                <button
                  type="button"
                  disabled={busyAction !== null || missingQr > 0}
                  onClick={() => handlePublish(periodKey)}
                  title={
                    missingQr > 0
                      ? `Upload Payment QR for ${missingQr} bill(s) first`
                      : `Publish ${meta?.draftCount} draft bill(s) for ${periodKey}`
                  }
                  className="mx-2 mb-2 rounded-lg bg-emerald-500 px-2 py-1 text-[10px] font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition inline-flex items-center justify-center gap-1"
                >
                  {busyAction === `pub:${periodKey}` ? (
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  ) : missingQr > 0 ? (
                    <QrCode className="h-2.5 w-2.5" />
                  ) : (
                    <Send className="h-2.5 w-2.5" />
                  )}
                  {busyAction === `pub:${periodKey}`
                    ? "Publishing..."
                    : missingQr > 0
                    ? `QR Needed (${missingQr})`
                    : "Publish"}
                </button>
              )}

              {isPublished && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleMakePending(periodKey)}
                  className="mx-2 mb-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 disabled:opacity-50 transition inline-flex items-center justify-center gap-1"
                >
                  {busyAction === `unpub:${periodKey}` && (
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  )}
                  {busyAction === `unpub:${periodKey}` ? "Moving..." : "Make Pending"}
                </button>
              )}
            </div>
          );
        })}
      </div>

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

      {/* Footer Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-[#1E3355] pt-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Selected:{" "}
          <span className="font-bold text-slate-900 dark:text-slate-50">
            {MONTHS[monthIndex]} {year}
          </span>{" "}
          <span className="font-mono text-[11px]">({selectedPeriod})</span>
          {selectedAllPublished && (
            <span className="ml-2 font-semibold text-emerald-600 dark:text-emerald-400">
              • Already published
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || selectedAllPublished}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 dark:bg-[#00BFFF] px-5 py-2 text-xs sm:text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {selectedAllPublished
                ? "Already Published"
                : buildingId === "ALL" && buildings.length > 1
                ? "Generate Draft Bills (All Buildings)"
                : "Generate Draft Bills"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
