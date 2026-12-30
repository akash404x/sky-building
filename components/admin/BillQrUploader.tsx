"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, QrCode, Upload } from "lucide-react";

export function BillQrUploader({
  billId,
  hasQr,
}: {
  billId: string;
  hasQr: boolean;
}) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(hasQr);
  const [error, setError] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/bills/${billId}/qr`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed");
      } else {
        setDone(true);
        router.refresh();
      }
    } catch {
      setError("Network error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-2.5 py-1 text-[11px] font-medium hover:border-sky-500">
          {uploading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : done ? (
            <Check className="h-3 w-3 text-emerald-500" />
          ) : (
            <Upload className="h-3 w-3 text-sky-600 dark:text-[#00BFFF]" />
          )}
          <span>{uploading ? "Uploading..." : done ? "Replace QR" : "Upload QR"}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
        {done && (
          <a
            href={`/api/bills/${billId}/qr`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-sky-600 dark:text-[#00BFFF] hover:underline"
          >
            <QrCode className="h-3 w-3" />
            View
          </a>
        )}
      </div>
      {error && <span className="text-[10px] text-red-500">{error}</span>}
    </div>
  );
}
