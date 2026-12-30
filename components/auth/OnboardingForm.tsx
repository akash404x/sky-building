"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";

export function OnboardingForm({
  mustChangePassword,
  needsProfile,
}: {
  mustChangePassword: boolean;
  needsProfile: boolean;
}) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [notificationEmail, setNotificationEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (mustChangePassword) {
      if (newPassword.length < 8) {
        setError("New password must be at least 8 characters.");
        return;
      }
      if (newPassword !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newPassword: mustChangePassword ? newPassword : undefined,
          fullName: needsProfile ? fullName : undefined,
          mobile: needsProfile ? mobile : undefined,
          permanentAddress: needsProfile ? permanentAddress : undefined,
          notificationEmail: needsProfile ? notificationEmail : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save details");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo ?? "/tenant/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving setup.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-500">
          {error}
        </div>
      )}

      {mustChangePassword && (
        <div className="space-y-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-[#00BFFF]">
            1. Set Your New Password
          </p>
          <div>
            <label className="block text-xs font-medium mb-1">New Password (min 8 chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter strong password"
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Confirm New Password *</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {needsProfile && (
        <div className="space-y-3 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            2. Your Contact & Receipt Email Details
          </p>
          <div>
            <label className="block text-xs font-medium mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Mobile Number *</label>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Personal Email (Receipts & Alerts will be sent here) *
            </label>
            <input
              type="email"
              required
              value={notificationEmail}
              onChange={(e) => setNotificationEmail(e.target.value)}
              placeholder="your.email@example.com"
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Permanent Address *</label>
            <textarea
              rows={2}
              required
              value={permanentAddress}
              onChange={(e) => setPermanentAddress(e.target.value)}
              placeholder="Your permanent home address"
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
        {loading ? "Saving..." : "Save & Continue to Portal"}
      </button>
    </form>
  );
}
