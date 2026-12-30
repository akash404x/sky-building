"use client";

import { useState } from "react";
import { Loader2, Pencil, Trash2, X } from "lucide-react";
import { deleteBuildingAction, updateBuildingAction } from "@/app/admin/actions";

interface BuildingInfo {
  id: string;
  code: string;
  name: string;
  address: string;
  ownerName: string;
  contactNumber: string;
  email: string;
}

export function BuildingActions({ building }: { building: BuildingInfo }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEdit(formData: FormData) {
    setSubmitting(true);
    setError(null);
    try {
      await updateBuildingAction(formData);
      setEditOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update building");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(formData: FormData) {
    setSubmitting(true);
    setError(null);
    try {
      await deleteBuildingAction(formData);
      setDeleteOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete building");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => {
          setError(null);
          setEditOpen(true);
        }}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
      >
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </button>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setDeleteOpen(true);
        }}
        className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/5 px-2.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/15 transition-colors"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>

      {/* Edit Building Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Edit Building ({building.code})
                </h3>
                <p className="text-xs text-slate-500">Update building details and contact info.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1E3355]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
                {error}
              </div>
            )}

            <form action={handleEdit} className="space-y-3">
              <input type="hidden" name="buildingId" value={building.id} />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Building Name</label>
                  <input
                    name="name"
                    defaultValue={building.name}
                    required
                    className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Owner Name</label>
                  <input
                    name="ownerName"
                    defaultValue={building.ownerName}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Address</label>
                <input
                  name="address"
                  defaultValue={building.address}
                  required
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Contact Number</label>
                  <input
                    name="contactNumber"
                    defaultValue={building.contactNumber}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Email</label>
                  <input
                    name="email"
                    type="email"
                    defaultValue={building.email}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3355] px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password-Protected Delete Modal */}
      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-white dark:bg-[#0B1736] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-red-500">
                  Delete {building.name}?
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  This permanently deletes the building, its floors, vacant rooms, and meters. Active tenants must be removed first.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1E3355]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
                {error}
              </div>
            )}

            <form action={handleDelete} className="space-y-3">
              <input type="hidden" name="buildingId" value={building.id} />

              <div>
                <label className="block text-xs font-medium mb-1">
                  Enter your Admin Password to confirm
                </label>
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Admin password"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteOpen(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3355] px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {submitting ? "Deleting..." : "Delete Building"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
