"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Pencil, X } from "lucide-react";
import type { PropertyProfile } from "@/lib/property";

interface PropertyPrefs {
  defaultDueDay: number;
  allowPartialPayments: boolean;
}

export function PropertySettingsCard({
  initialProfile,
  initialPrefs,
  action,
}: {
  initialProfile: PropertyProfile;
  initialPrefs: PropertyPrefs;
  action: (formData: FormData) => Promise<void>;
}) {
  const router = useRouter();
  const hasSavedDetails = Boolean(
    initialProfile.primaryPhone || initialProfile.ownerName || initialProfile.address
  );
  const [isEditing, setIsEditing] = useState(!hasSavedDetails);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(formData: FormData) {
    setSaving(true);
    setError("");
    setSavedMsg("");
    try {
      await action(formData);
      setIsEditing(false);
      setSavedMsg("Property details saved successfully.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save property details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Public Property & Contact Details
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEditing
              ? "Update details shown publicly on the homepage, Contact, and Buildings pages."
              : "These details are currently saved and visible on the public website."}
          </p>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              setSavedMsg("");
              setError("");
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-600 dark:text-[#00BFFF] hover:bg-sky-500/20"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Property Details
          </button>
        )}
      </div>

      {savedMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}

      {!isEditing ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Property Name</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-50">
                {initialProfile.propertyName || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Public Contact Person / Owner</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-50">
                {initialProfile.ownerName || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Primary Contact Number</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-50">
                {initialProfile.primaryPhone || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Alternate Contact Number</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-50">
                {initialProfile.alternatePhone || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Public Contact Email</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-50 truncate">
                {initialProfile.contactEmail || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Billing Defaults</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-50">
                Due Day: {initialPrefs.defaultDueDay}th • Partial:{" "}
                {initialPrefs.allowPartialPayments ? "ON" : "OFF"}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Property Address</p>
              <p className="mt-0.5 text-slate-800 dark:text-slate-200">
                {initialProfile.address || "—"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3.5">
              <p className="text-[11px] text-slate-500">Homepage Description</p>
              <p className="mt-0.5 text-slate-800 dark:text-slate-200">
                {initialProfile.description || "—"}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form action={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Property Name *</label>
              <input
                name="propertyName"
                defaultValue={initialProfile.propertyName}
                required
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Public Contact Person / Owner Name
              </label>
              <input
                name="ownerName"
                defaultValue={initialProfile.ownerName}
                placeholder="e.g. Akash Singh"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                Primary Contact Number (Shown Publicly) *
              </label>
              <input
                name="primaryPhone"
                type="tel"
                defaultValue={initialProfile.primaryPhone}
                placeholder="+91 98XXX XXXXX"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Alternate Contact Number (Optional)
              </label>
              <input
                name="alternatePhone"
                type="tel"
                defaultValue={initialProfile.alternatePhone}
                placeholder="+91 98XXX XXXXX"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Public Contact Email
              </label>
              <input
                name="contactEmail"
                type="email"
                defaultValue={initialProfile.contactEmail}
                placeholder="contact@skybuilding.in"
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Property Address</label>
            <input
              name="address"
              defaultValue={initialProfile.address}
              placeholder="Full street address, city, state, PIN"
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Short Description (Homepage)</label>
            <textarea
              name="description"
              rows={2}
              defaultValue={initialProfile.description}
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>

          <div className="border-t border-slate-200 dark:border-[#1E3355] pt-4 grid gap-4 sm:grid-cols-2 items-center">
            <div>
              <label className="block text-xs font-medium mb-1">
                Default Monthly Rent Due Day (1–28)
              </label>
              <input
                name="defaultDueDay"
                type="number"
                min={1}
                max={28}
                defaultValue={String(initialPrefs.defaultDueDay)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mt-4 sm:mt-5">
              <input
                type="checkbox"
                name="allowPartialPayments"
                defaultChecked={initialPrefs.allowPartialPayments}
              />
              Allow partial bill payments (Currency: INR • Timezone: Asia/Kolkata)
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving..." : "Save Property Details"}
            </button>
            {hasSavedDetails && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setError("");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3355] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#06122D]"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
