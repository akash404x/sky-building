"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, QrCode, RotateCcw, Send } from "lucide-react";

interface PublishPeriodCardProps {
  billingPeriod: string;
  buildingNames: string[];
  hasDraft: boolean;
  draftBillCount: number;
  missingQrCount: number;
  onPublish: (billingPeriod: string) => Promise<{ ok: boolean; message: string }>;
  onUnpublish: (billingPeriod: string) => Promise<{ ok: boolean; message: string }>;
}

export function PublishPeriodCard({
  billingPeriod,
  buildingNames,
  hasDraft,
  draftBillCount,
  missingQrCount,
  onPublish,
  onUnpublish,
}: PublishPeriodCardProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [reverting, setReverting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const blockedByQr = hasDraft && missingQrCount > 0;
  const nothingToPublish = hasDraft && draftBillCount === 0;

  async function handlePublish() {
    if (blockedByQr || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await onPublish(billingPeriod);
      setFeedback(res);
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to publish bills.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnpublish() {
    if (reverting) return;
    setReverting(true);
    setFeedback(null);
    try {
      const res = await onUnpublish(billingPeriod);
      setFeedback(res);
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      setFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to move back to draft.",
      });
    } finally {
      setReverting(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-sm text-slate-900 dark:text-slate-50">
            {billingPeriod}{" "}
            <span className="text-xs font-normal text-slate-500">
              • {buildingNames.length > 1 ? `All Buildings (${buildingNames.length})` : buildingNames[0]}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hasDraft
              ? `${draftBillCount} draft bill(s) ready • ${buildingNames.join(", ")}`
              : `Status: PUBLISHED • ${buildingNames.join(", ")}`}
          </p>
        </div>

        {hasDraft ? (
          <button
            type="button"
            disabled={submitting || blockedByQr || nothingToPublish}
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                {blockedByQr
                  ? "QR Required to Publish"
                  : buildingNames.length > 1
                  ? "Publish All Buildings"
                  : "Publish Bills"}
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            disabled={reverting}
            onClick={handleUnpublish}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 disabled:opacity-50 transition"
          >
            {reverting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Moving...
              </>
            ) : (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Move to Pending (Draft)
              </>
            )}
          </button>
        )}
      </div>

      {blockedByQr && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          <QrCode className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>
            Upload Payment QR for <strong>{missingQrCount}</strong> bill(s) above or below before publishing {billingPeriod}.
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-medium ${
            feedback.ok
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-500" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
}
