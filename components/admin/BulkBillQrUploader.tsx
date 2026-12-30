"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, QrCode, CheckCircle2 } from "lucide-react";

interface BulkBillQrUploaderProps {
  periods: string[];
}

export function BulkBillQrUploader({ periods }: BulkBillQrUploaderProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedPeriod, setSelectedPeriod] = useState("ALL_UNPAID");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("billingPeriod", selectedPeriod);

      const res = await fetch("/api/bills/bulk-qr", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Bulk QR upload failed");
        return;
      }
      setMessage(`QR applied to ${data.updatedCount} bill(s).`);
      router.refresh();
    } catch {
      setError("Network error while uploading bulk QR");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="rounded-xl border border-sky-500/30 bg-white dark:bg-[#0B1736] p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-0.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
          <QrCode className="h-4 w-4 text-sky-600 dark:text-[#00BFFF]" />
          Send Same Payment QR to All Bills
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Upload one QR image once to apply it to all selected bills. You can still override any individual bill below.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          disabled={uploading}
          className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-xs"
        >
          <option value="ALL_UNPAID">All Active / Unpaid Bills</option>
          {periods.map((p) => (
            <option key={p} value={p}>
              Period: {p}
            </option>
          ))}
        </select>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {uploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Applying QR...
            </>
          ) : (
            <>
              <QrCode className="h-3.5 w-3.5" />
              Upload & Apply Same QR
            </>
          )}
        </button>
      </div>

      {(message || error) && (
        <div className="w-full text-xs">
          {message && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {message}
            </span>
          )}
          {error && <span className="text-red-500 font-medium">{error}</span>}
        </div>
      )}
    </div>
  );
}
