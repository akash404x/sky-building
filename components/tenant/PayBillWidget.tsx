"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, CreditCard, Loader2, QrCode, Upload } from "lucide-react";
import { formatINR } from "@/lib/money";

export function PayBillWidget({
  billId,
  billCode,
  balancePaise,
  hasQr,
  hasPendingProof,
}: {
  tenantId: string;
  billId: string;
  billCode: string;
  balancePaise: number;
  hasQr: boolean;
  hasPendingProof: boolean;
}) {
  const router = useRouter();
  const [showQrModal, setShowQrModal] = useState(false);
  const [amountRupees, setAmountRupees] = useState(String(balancePaise / 100));
  const [referenceNumber, setReferenceNumber] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(hasPendingProof);

  async function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!proofFile) {
      setError("Please upload the screenshot of your payment first.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const amountPaise = Math.round(Number(amountRupees) * 100);
      const formData = new FormData();
      formData.append("billId", billId);
      formData.append("amountPaise", String(amountPaise));
      formData.append("referenceNumber", referenceNumber);
      formData.append("file", proofFile);

      const res = await fetch("/api/payments/submit-proof", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit payment screenshot");
        setLoading(false);
        return;
      }

      setSubmitted(true);
      setShowQrModal(false);
      router.refresh();
    } catch {
      setError("Network error while uploading payment proof.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-2">
        <div className="flex items-center gap-2 text-amber-500 font-semibold text-sm">
          <Clock className="h-5 w-5 shrink-0" />
          Payment Proof Submitted — Awaiting Admin Verification
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Wait for the admin to verify your payment, then your receipt will be generated and emailed to you automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Pay Bill {billCode}</h3>
          <p className="text-xs text-slate-500">Remaining Balance: {formatINR(balancePaise)}</p>
        </div>
        {!showQrModal && (
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90"
          >
            <CreditCard className="h-4 w-4" />
            Pay Now
          </button>
        )}
      </div>

      {showQrModal && (
        <div className="rounded-xl border border-sky-500/30 bg-slate-50 dark:bg-[#06122D] p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <QrCode className="h-4 w-4 text-sky-600 dark:text-[#00BFFF]" />
                QR Code Payment ({formatINR(balancePaise)})
              </h4>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Scan the QR to do payment, or take a screenshot of the QR and do the payment, and upload the screenshot of the payment here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="text-xs text-slate-500 hover:underline"
            >
              Close
            </button>
          </div>

          {/* Owner-uploaded QR code */}
          <div className="flex justify-center">
            {hasQr ? (
              <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white p-3 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/bills/${billId}/qr`}
                  alt={`Payment QR for ${billCode}`}
                  className="mx-auto max-h-64 w-auto rounded"
                />
                <a
                  href={`/api/bills/${billId}/qr`}
                  download={`${billCode}-QR.png`}
                  className="mt-2 inline-block text-xs font-medium text-sky-600 hover:underline"
                >
                  Download / Save QR Image
                </a>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#1E3355] p-6 text-center text-xs text-slate-500">
                Owner has not uploaded the QR code for this bill yet. Please ask the owner to upload the QR code in Monthly Billing.
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmitProof} className="space-y-3 border-t border-slate-200 dark:border-[#1E3355] pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">Amount Paid (₹)</label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max={balancePaise / 100}
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  UTR / Transaction Ref (Optional)
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="e.g. 432198765432"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Upload Payment Screenshot *
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-sky-500/50 bg-white dark:bg-[#0B1736] px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-sky-500">
                <Upload className="h-4 w-4 text-sky-600 dark:text-[#00BFFF]" />
                <span>
                  {proofFile ? proofFile.name : "Choose payment screenshot (PNG, JPG, WEBP, PDF)"}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {loading ? "Submitting..." : "Okay — Submit Payment Screenshot"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
