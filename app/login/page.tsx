"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

type LoginStep = "email" | "password" | "reset-password" | "2fa";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [setupInfo, setSetupInfo] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCheckEmail(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Email not found");
        setLoading(false);
        return;
      }
      setEmail(data.email ?? email);
      if (data.requiresPasswordReset) {
        setStep("reset-password");
      } else {
        setStep("password");
      }
    } catch {
      setError("Network error while checking email.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid password");
        setLoading(false);
        return;
      }
      if (data.requires2faSetup && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setSetupInfo({ secret: data.secret, qrDataUrl: data.qrDataUrl });
        setStep("2fa");
        setLoading(false);
        return;
      }
      if (data.requires2fa && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setSetupInfo(null);
        setStep("2fa");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  }

  async function handleCompleteReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/complete-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to reset password");
        setLoading(false);
        return;
      }
      if (data.requires2fa && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setSetupInfo(null);
        setStep("2fa");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Network error while setting new password.");
      setLoading(false);
    }
  }

  async function handleVerify2fa(e: React.FormEvent) {
    e.preventDefault();
    if (!challengeToken) return;
    setLoading(true);
    setError("");
    try {
      const endpoint = setupInfo ? "/api/auth/2fa/verify-setup" : "/api/auth/2fa/verify";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken, code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Invalid 2FA code");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo ?? "/admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error while verifying 2FA code.");
      setLoading(false);
    }
  }

  function resetToEmail() {
    setStep("email");
    setPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setChallengeToken(null);
    setSetupInfo(null);
    setTotpCode("");
    setError("");
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-slate-50 dark:bg-[#030712]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0B142B]/90 backdrop-blur-xl p-8 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.65)]">
        <div className="flex justify-center mb-6">
          <Logo href="/" showTagline />
        </div>

        <h1 className="text-xl font-bold text-center text-slate-900 dark:text-slate-50">
          {step === "reset-password"
            ? "Create New Password"
            : step === "2fa"
            ? setupInfo
              ? "Set Up Mandatory Admin 2FA"
              : "Two-Factor Authentication"
            : step === "password"
            ? "Enter Your Password"
            : "Sign in to Sky Building"}
        </h1>
        <p className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">
          {step === "reset-password"
            ? "Password reset is enabled by admin. Set a new password to sign in."
            : step === "2fa"
            ? setupInfo
              ? "Scan the QR code in Google Authenticator / Authy, then enter the 6-digit code"
              : "Enter the 6-digit code from your Authenticator app"
            : step === "password"
            ? "Email verified. Enter your password to continue."
            : "Enter your registered email address to continue"}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-500">
            {error}
          </div>
        )}

        {/* STEP 1: EMAIL */}
        {step === "email" && (
          <form onSubmit={handleCheckEmail} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {loading ? "Checking..." : "Continue"}
            </button>
          </form>
        )}

        {/* STEP 2A: PASSWORD */}
        {step === "password" && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400 truncate">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {email}
              </span>
              <button
                type="button"
                onClick={resetToEmail}
                className="ml-2 shrink-0 font-semibold text-sky-600 dark:text-[#00BFFF] hover:underline"
              >
                Change
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-sky-600 dark:text-[#00BFFF] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        {/* STEP 2B: ADMIN-APPROVED PASSWORD RESET */}
        {step === "reset-password" && (
          <form onSubmit={handleCompleteReset} className="mt-6 space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400 truncate">
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                {email}
              </span>
              <button
                type="button"
                onClick={resetToEmail}
                className="ml-2 shrink-0 font-semibold text-sky-600 dark:text-[#00BFFF] hover:underline"
              >
                Change
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                New Password (min 8 chars)
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  autoFocus
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Saving..." : "Save New Password & Sign In"}
            </button>
          </form>
        )}

        {/* STEP 3: 2FA */}
        {step === "2fa" && challengeToken && (
          <form onSubmit={handleVerify2fa} className="mt-6 space-y-4">
            {setupInfo && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4 text-center space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={setupInfo.qrDataUrl}
                  alt="Admin 2FA QR Code"
                  className="mx-auto h-40 w-40 rounded-lg border border-slate-200 bg-white p-2"
                />
                <div className="text-xs">
                  <p className="text-slate-500 mb-1">Or enter setup key manually:</p>
                  <code className="inline-block rounded bg-slate-100 dark:bg-[#06122D] px-2.5 py-1 font-mono text-[11px] text-sky-600 dark:text-[#00BFFF] select-all">
                    {setupInfo.secret}
                  </code>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                6-Digit Authenticator Code
              </label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-3 h-4 w-4 text-sky-500" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-10 pr-3.5 py-2.5 text-center text-lg font-mono tracking-[0.35em] text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <button
              type="button"
              onClick={resetToEmail}
              className="w-full text-xs text-slate-500 hover:underline"
            >
              ← Use a different account
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-slate-500 dark:text-slate-400 hover:underline">
            ← Back to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
