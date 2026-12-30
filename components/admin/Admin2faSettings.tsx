"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";

export function Admin2faSettings({
  initialEnabled,
}: {
  initialEnabled: boolean;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [setupData, setSetupData] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [code, setCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function startSetup() {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not start 2FA setup");
      } else {
        setSetupData(data);
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function confirmEnable(e: React.FormEvent) {
    e.preventDefault();
    if (!setupData) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: setupData.secret, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid code");
      } else {
        setEnabled(true);
        setSetupData(null);
        setCode("");
        setSuccess("Two-Factor Authentication is now enabled for your admin account.");
        router.refresh();
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function confirmDisable(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: disablePassword, code: disableCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not disable 2FA");
      } else {
        setEnabled(false);
        setDisablePassword("");
        setDisableCode("");
        setSuccess("Two-Factor Authentication has been disabled.");
        router.refresh();
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {enabled ? (
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-amber-500" />
          )}
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-slate-50">
              Admin Two-Factor Authentication (2FA)
            </h2>
            <p className="text-xs text-slate-500">
              Protect your admin login with Google Authenticator, Authy, or any TOTP app.
            </p>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            enabled
              ? "bg-emerald-500/10 text-emerald-500"
              : "bg-amber-500/10 text-amber-500"
          }`}
        >
          {enabled ? "ENABLED" : "NOT ENABLED"}
        </span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {!enabled && !setupData && (
        <button
          type="button"
          onClick={startSetup}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Enable 2FA Authenticator
        </button>
      )}

      {!enabled && setupData && (
        <form onSubmit={confirmEnable} className="space-y-4 border-t border-slate-200 dark:border-[#1E3355] pt-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            1. Scan this QR code in Google Authenticator / Authy, or enter the key manually:
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={setupData.qrDataUrl}
              alt="2FA QR Code"
              className="h-40 w-40 rounded-lg border border-slate-200 bg-white p-2"
            />
            <div className="space-y-2 text-xs">
              <p className="text-slate-500">Manual Setup Key:</p>
              <code className="block rounded bg-slate-100 dark:bg-[#06122D] px-3 py-1.5 font-mono text-sky-600 dark:text-[#00BFFF] select-all">
                {setupData.secret}
              </code>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                2. Enter 6-Digit Code to Confirm *
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm font-mono tracking-widest"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              {loading ? "Verifying..." : "Verify & Activate 2FA"}
            </button>
            <button
              type="button"
              onClick={() => setSetupData(null)}
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] px-3 py-2 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {enabled && (
        <form onSubmit={confirmDisable} className="space-y-3 border-t border-slate-200 dark:border-[#1E3355] pt-4">
          <p className="text-xs text-slate-500">
            To disable 2FA, confirm your password and current 6-digit authenticator code:
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="password"
              required
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder="Admin password"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-xs"
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit code"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10"
            >
              Disable 2FA
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
