"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";

export function ResetMeterButton({
  meterId,
  meterNumber,
  currentReading,
}: {
  meterId: string;
  meterNumber: string;
  currentReading: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/meters/${meterId}/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to reset meter");
        setLoading(false);
        return;
      }
      setOpen(false);
      setPassword("");
      setReason("");
      router.refresh();
    } catch {
      setError("Network error while resetting meter");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={currentReading === 0}
        className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 px-2.5 py-1 text-xs font-medium text-amber-500 hover:bg-amber-500/10 disabled:opacity-40"
      >
        <RotateCcw className="h-3 w-3" />
        Reset to 0
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 shadow-xl text-left">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Reset Meter {meterNumber} to 0 kWh
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Current reading is <strong>{currentReading} kWh</strong>. Enter your admin password to confirm resetting this meter to 0.
            </p>

            {error && (
              <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
                {error}
              </div>
            )}

            <form onSubmit={handleReset} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Admin Password *
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your login password"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Reason (Optional)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Meter replaced / new tenancy reset"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setError("");
                    setPassword("");
                  }}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3355] px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm Reset to 0
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
