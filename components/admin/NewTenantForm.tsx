"use client";

import { useState } from "react";
import { KeyRound, RefreshCw } from "lucide-react";
import { formatINR } from "@/lib/money";
import { SubmitButton } from "@/components/ui/SubmitButton";

interface VacantRoom {
  id: string;
  roomNumber: string;
  monthlyRentPaise: number;
  floor: { name: string };
}

function generateTempPassword(length = 10): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#";
  let out = "";
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  for (let i = 0; i < length; i++) {
    out += chars[arr[i] % chars.length];
  }
  return out;
}

export function NewTenantForm({
  vacantRooms,
  action,
}: {
  vacantRooms: VacantRoom[];
  action: (formData: FormData) => Promise<void>;
}) {
  const [loginEmail, setLoginEmail] = useState("");
  const [tempPassword, setTempPassword] = useState(() => generateTempPassword());
  const [hasOutstanding, setHasOutstanding] = useState<"no" | "yes">("no");

  return (
    <form
      action={action}
      className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4"
    >
      <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3.5 text-xs text-slate-600 dark:text-slate-300">
        Create a <strong>Login ID (dummy email)</strong> and a <strong>temporary password</strong> for the tenant. On first login, the system will automatically require them to change their password and enter their real name, address, mobile number, and personal email (used for receipts).
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium mb-1">
            Login ID (Dummy Email for Sign-In Only) *
          </label>
          <input
            name="email"
            type="email"
            required
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="e.g. room101@skybuilding.in"
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">
            Temporary Password *
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                name="password"
                type="text"
                required
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] pl-9 pr-3 py-2 text-sm font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => setTempPassword(generateTempPassword())}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3355] px-3 py-2 text-xs font-medium hover:border-sky-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Generate
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium mb-1">
            Display Label (Optional — tenant updates on login)
          </label>
          <input
            name="fullName"
            placeholder="e.g. Room F01 Resident"
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">
            Mobile (Optional — tenant updates on login)
          </label>
          <input
            name="mobile"
            placeholder="+91 ..."
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium mb-1">Assign Vacant Room *</label>
          <select
            name="roomId"
            required
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          >
            {vacantRooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.roomNumber} ({r.floor.name}) — {formatINR(r.monthlyRentPaise)}/mo
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Initial Meter Reading</label>
          <input
            name="initialReading"
            type="number"
            min={0}
            defaultValue={0}
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Previous / Opening Outstanding Balance Question */}
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Any Previous Outstanding Money?
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              If this tenant already owes any pending balance, it will be added to their account and next monthly bill.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setHasOutstanding("no")}
              className={`rounded-md px-3 py-1 transition ${
                hasOutstanding === "no"
                  ? "bg-slate-200 dark:bg-[#1E3355] text-slate-900 dark:text-white"
                  : "text-slate-500"
              }`}
            >
              No
            </button>
            <button
              type="button"
              onClick={() => setHasOutstanding("yes")}
              className={`rounded-md px-3 py-1 transition ${
                hasOutstanding === "yes"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-500"
              }`}
            >
              Yes
            </button>
          </div>
        </div>

        <input type="hidden" name="hasOutstanding" value={hasOutstanding} />

        {hasOutstanding === "yes" && (
          <div className="grid gap-3 sm:grid-cols-2 pt-1">
            <div>
              <label className="block text-xs font-medium mb-1">
                Outstanding Amount (₹) *
              </label>
              <input
                name="openingOutstanding"
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="e.g. 2000"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Reason / Note (Optional)
              </label>
              <input
                name="outstandingNote"
                placeholder="e.g. Previous rent / electricity balance"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      </div>

      <SubmitButton
        pendingText="Creating Tenant..."
        className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950"
      >
        Create Tenant & Assign Room
      </SubmitButton>
    </form>
  );
}
