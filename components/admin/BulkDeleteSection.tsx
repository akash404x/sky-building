"use client";

import React, { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Trash2 } from "lucide-react";

interface BulkContextValue {
  selectedIds: string[];
  allIds: string[];
  toggleOne: (id: string) => void;
  toggleAll: () => void;
  isAllSelected: boolean;
}

const BulkContext = createContext<BulkContextValue>({
  selectedIds: [],
  allIds: [],
  toggleOne: () => {},
  toggleAll: () => {},
  isAllSelected: false,
});

export function BulkDeleteSection({
  entityType,
  allIds,
  label,
  children,
}: {
  entityType: string;
  allIds: string[];
  label: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isAllSelected = allIds.length > 0 && selectedIds.length === allIds.length;

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleAll() {
    setSelectedIds((prev) => (prev.length === allIds.length ? [] : [...allIds]));
  }

  async function handleConfirmDelete(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType,
          ids: selectedIds,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Delete failed");
        setLoading(false);
        return;
      }
      setSelectedIds([]);
      setPassword("");
      setModalOpen(false);
      router.refresh();
    } catch {
      setError("Network error while deleting");
    } finally {
      setLoading(false);
    }
  }

  return (
    <BulkContext.Provider
      value={{ selectedIds, allIds, toggleOne, toggleAll, isAllSelected }}
    >
      <div className="space-y-3">
        {allIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-4 py-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={toggleAll}
                className="rounded border-slate-300"
              />
              <span>
                Select All {label} ({allIds.length})
              </span>
            </label>

            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => {
                setError("");
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/15 border border-red-500/40 px-3.5 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/25 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected ({selectedIds.length})
            </button>
          </div>
        )}

        {children}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 shadow-xl">
            <div className="flex items-center gap-2 text-red-500">
              <Lock className="h-5 w-5" />
              <h3 className="text-base font-bold">
                Confirm Delete ({selectedIds.length} {label})
              </h3>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Enter your admin password to permanently delete the selected {label} and free up storage space.
            </p>

            {error && (
              <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
                {error}
              </div>
            )}

            <form onSubmit={handleConfirmDelete} className="mt-4 space-y-3">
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
                  placeholder="Enter your admin password"
                  className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setPassword("");
                    setError("");
                  }}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3355] px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm Delete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </BulkContext.Provider>
  );
}

export function BulkSelectAllCheckbox() {
  const { isAllSelected, toggleAll } = useContext(BulkContext);
  return (
    <input
      type="checkbox"
      checked={isAllSelected}
      onChange={toggleAll}
      aria-label="Select all rows"
      className="rounded border-slate-300 cursor-pointer"
    />
  );
}

export function BulkItemCheckbox({ id }: { id: string }) {
  const { selectedIds, toggleOne } = useContext(BulkContext);
  return (
    <input
      type="checkbox"
      checked={selectedIds.includes(id)}
      onChange={() => toggleOne(id)}
      aria-label="Select row"
      className="rounded border-slate-300 cursor-pointer"
    />
  );
}
