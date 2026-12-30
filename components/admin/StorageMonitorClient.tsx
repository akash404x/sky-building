"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Database,
  ExternalLink,
  HardDrive,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface StorageStatsResponse {
  r2: {
    provider: "r2" | "supabase" | "local";
    bucketName: string;
    totalObjects: number;
    totalBytes: number;
    totalMB: number;
    totalGB: number;
    quotaBytes: number;
    quotaGB: number;
    usedPercent: number;
    breakdown: Record<
      "bills-qr" | "payment-screenshots" | "tenant-documents" | "receipts" | "other",
      { count: number; bytes: number }
    >;
  };
  database: {
    usedBytes: number;
    usedMB: number;
    quotaBytes: number;
    quotaMB: number;
    usedPercent: number;
    rowCounts: {
      users: number;
      tenants: number;
      bills: number;
      payments: number;
      documents: number;
    };
  };
  recentFiles: Array<{
    id: string;
    source: "document" | "bill-qr" | "payment-proof" | "receipt";
    filename: string;
    category: string;
    sizeBytes: number | null;
    uploadedAt: string;
    viewUrl: string;
    storageKey: string;
  }>;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function StorageMonitorClient() {
  const [data, setData] = useState<StorageStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/storage/stats", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to load storage statistics");
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while loading storage statistics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  async function handleDelete(source: string, id: string, key: string) {
    setDeletingKey(key);
    try {
      const res = await fetch(
        `/api/admin/storage/stats?source=${encodeURIComponent(source)}&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        await loadStats();
      } else {
        const json = await res.json();
        setError(json.error ?? "Failed to delete file");
      }
    } catch {
      setError("Network error while deleting file");
    } finally {
      setDeletingKey(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-52 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]" />
          <div className="h-52 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]" />
        </div>
        <div className="h-64 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-500 flex items-center justify-between">
        <span>{error}</span>
        <button
          type="button"
          onClick={loadStats}
          className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const categories: Array<{
    key: keyof StorageStatsResponse["r2"]["breakdown"];
    label: string;
  }> = [
    { key: "bills-qr", label: "Bills QR Codes" },
    { key: "payment-screenshots", label: "Payment Screenshots" },
    { key: "tenant-documents", label: "Tenant Documents" },
    { key: "receipts", label: "Generated Receipts" },
    { key: "other", label: "Other Files" },
  ];

  const r2FreeGB = Math.max(0, data.r2.quotaGB - data.r2.totalGB);
  const dbFreeMB = Math.max(0, data.database.quotaMB - data.database.usedMB);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            R2 Storage & Supabase DB Monitor
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Active Provider:{" "}
            <span className="font-semibold uppercase text-sky-600 dark:text-[#00BFFF]">
              {data.r2.provider}
            </span>{" "}
            ({data.r2.bucketName})
          </p>
        </div>

        <button
          type="button"
          onClick={loadStats}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3.5 py-2 text-xs font-medium hover:border-sky-500"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Stats
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}

      {/* Top Cards: R2 + Supabase DB */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-5 w-5 text-sky-600 dark:text-[#00BFFF]" />
              <h2 className="font-semibold text-slate-900 dark:text-slate-50">
                Object Storage ({data.r2.provider === "r2" ? "Cloudflare R2" : data.r2.provider})
              </h2>
            </div>
            <span className="text-xs font-mono text-sky-600 dark:text-[#00BFFF]">
              {data.r2.usedPercent}% used
            </span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#06122D]">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${Math.max(1.5, data.r2.usedPercent)}%` }}
            />
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2.5">
              <p className="text-slate-500">Quota</p>
              <p className="mt-1 font-bold">{data.r2.quotaGB} GB</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2.5">
              <p className="text-slate-500">Used</p>
              <p className="mt-1 font-bold text-amber-500">{data.r2.totalMB} MB</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2.5">
              <p className="text-slate-500">Free</p>
              <p className="mt-1 font-bold text-emerald-500">{r2FreeGB.toFixed(2)} GB</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2.5">
              <p className="text-slate-500">Files</p>
              <p className="mt-1 font-bold">{data.r2.totalObjects}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="h-5 w-5 text-sky-600 dark:text-[#00BFFF]" />
              <h2 className="font-semibold text-slate-900 dark:text-slate-50">
                Supabase PostgreSQL Database
              </h2>
            </div>
            <span className="text-xs font-mono text-sky-600 dark:text-[#00BFFF]">
              {data.database.usedPercent}% used
            </span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#06122D]">
            <div
              className="h-full rounded-full bg-sky-600 dark:bg-[#00BFFF]"
              style={{ width: `${Math.max(2, data.database.usedPercent)}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2.5">
              <p className="text-slate-500">Free Quota</p>
              <p className="mt-1 font-bold">{data.database.quotaMB} MB</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2.5">
              <p className="text-slate-500">Used</p>
              <p className="mt-1 font-bold text-amber-500">{data.database.usedMB} MB</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2.5">
              <p className="text-slate-500">Free</p>
              <p className="mt-1 font-bold text-emerald-500">{dbFreeMB.toFixed(2)} MB</p>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-[#1E3355] pt-3 text-xs text-slate-500 flex flex-wrap gap-4">
            <span>Users: {data.database.rowCounts.users}</span>
            <span>Tenants: {data.database.rowCounts.tenants}</span>
            <span>Bills: {data.database.rowCounts.bills}</span>
            <span>Payments: {data.database.rowCounts.payments}</span>
            <span>Documents: {data.database.rowCounts.documents}</span>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#1E3355]">
          <h2 className="text-sm font-semibold">Storage Breakdown by Category</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Prefix / Category</th>
              <th className="px-4 py-3">Object Count</th>
              <th className="px-4 py-3">Space Used</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
            {categories.map((cat) => {
              const item = data.r2.breakdown[cat.key];
              return (
                <tr key={cat.key}>
                  <td className="px-4 py-3">
                    <span className="font-medium">{cat.label}</span>
                    <span className="ml-2 font-mono text-xs text-slate-500">
                      ({cat.key}/)
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{item.count}</td>
                  <td className="px-4 py-3 font-semibold text-xs">
                    {formatBytes(item.bytes)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Recent Files */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#1E3355]">
          <h2 className="text-sm font-semibold">Recent Stored Files</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Filename</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {data.recentFiles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                    No files uploaded yet.
                  </td>
                </tr>
              ) : (
                data.recentFiles.map((f) => (
                  <tr key={`${f.source}-${f.id}`}>
                    <td className="px-4 py-3 font-medium text-xs">{f.filename}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {f.category}
                    </td>
                    <td className="px-4 py-3 text-xs">{formatBytes(f.sizeBytes)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(f.uploadedAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-4 py-3 text-right text-xs space-x-2">
                      <a
                        href={f.viewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-[#1E3355] px-2.5 py-1 hover:border-sky-500"
                      >
                        <ExternalLink className="h-3 w-3" />
                        View
                      </a>
                      <button
                        type="button"
                        disabled={deletingKey === f.storageKey}
                        onClick={() => handleDelete(f.source, f.id, f.storageKey)}
                        className="inline-flex items-center gap-1 rounded-md border border-red-500/30 px-2.5 py-1 text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        {deletingKey === f.storageKey ? "..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
