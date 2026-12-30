import { NextRequest, NextResponse } from "next/server";
import { AuthError, recordAuditLog, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile, getBucketStats, getSignedDownloadUrl } from "@/lib/storage";

const SUPABASE_FREE_DB_BYTES = 500 * 1024 * 1024; // 500 MB

export async function GET() {
  try {
    await requireRoles(["SUPER_ADMIN", "ADMIN"]);

    const [
      bucketStats,
      dbSizeRows,
      usersCount,
      tenantsCount,
      billsCount,
      paymentsCount,
      documentsCount,
      recentDocs,
      recentQrBills,
      recentProofPayments,
      recentReceipts,
    ] = await Promise.all([
      getBucketStats(),
      prisma.$queryRaw<Array<{ size_bytes: bigint }>>`
        SELECT pg_database_size(current_database()) AS size_bytes
      `,
      prisma.user.count(),
      prisma.tenant.count(),
      prisma.bill.count(),
      prisma.payment.count(),
      prisma.document.count(),
      prisma.document.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.bill.findMany({
        where: { paymentQrKey: { not: null } },
        orderBy: { updatedAt: "desc" },
        take: 10,
        select: { id: true, billCode: true, paymentQrKey: true, updatedAt: true },
      }),
      prisma.payment.findMany({
        where: { proofUrl: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, paymentCode: true, proofUrl: true, createdAt: true },
      }),
      prisma.receipt.findMany({
        where: { pdfStorageKey: { not: null } },
        orderBy: { issuedAt: "desc" },
        take: 10,
        select: {
          id: true,
          receiptCode: true,
          pdfStorageKey: true,
          pdfSizeBytes: true,
          issuedAt: true,
        },
      }),
    ]);

    const dbUsedBytes = Number(dbSizeRows[0]?.size_bytes ?? 0);

    type RecentFileItem = {
      id: string;
      source: "document" | "bill-qr" | "payment-proof" | "receipt";
      filename: string;
      category: string;
      sizeBytes: number | null;
      uploadedAt: string;
      viewUrl: string;
      storageKey: string;
    };

    const rawItems: RecentFileItem[] = [];

    for (const d of recentDocs) {
      const signed = await getSignedDownloadUrl(d.storageKey, 3600);
      rawItems.push({
        id: d.id,
        source: "document",
        filename: d.fileName,
        category: "tenant-documents",
        sizeBytes: d.fileSize,
        uploadedAt: d.createdAt.toISOString(),
        viewUrl: signed ?? `/api/documents/${d.id}`,
        storageKey: d.storageKey,
      });
    }

    for (const b of recentQrBills) {
      if (!b.paymentQrKey) continue;
      const signed = await getSignedDownloadUrl(b.paymentQrKey, 3600);
      rawItems.push({
        id: b.id,
        source: "bill-qr",
        filename: `${b.billCode}-QR`,
        category: "bills-qr",
        sizeBytes: null,
        uploadedAt: b.updatedAt.toISOString(),
        viewUrl: signed ?? `/api/bills/${b.id}/qr`,
        storageKey: b.paymentQrKey,
      });
    }

    for (const p of recentProofPayments) {
      if (!p.proofUrl) continue;
      const signed = await getSignedDownloadUrl(p.proofUrl, 3600);
      rawItems.push({
        id: p.id,
        source: "payment-proof",
        filename: `${p.paymentCode}-screenshot`,
        category: "payment-screenshots",
        sizeBytes: null,
        uploadedAt: p.createdAt.toISOString(),
        viewUrl: signed ?? `/api/payments/${p.id}/proof`,
        storageKey: p.proofUrl,
      });
    }

    for (const r of recentReceipts) {
      if (!r.pdfStorageKey) continue;
      const signed = await getSignedDownloadUrl(r.pdfStorageKey, 3600);
      rawItems.push({
        id: r.id,
        source: "receipt",
        filename: `${r.receiptCode}.pdf`,
        category: "receipts",
        sizeBytes: r.pdfSizeBytes,
        uploadedAt: r.issuedAt.toISOString(),
        viewUrl: signed ?? `/api/receipts/${r.id}`,
        storageKey: r.pdfStorageKey,
      });
    }

    rawItems.sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );

    return NextResponse.json({
      r2: {
        provider: bucketStats.provider,
        bucketName: bucketStats.bucketName,
        totalObjects: bucketStats.totalObjects,
        totalBytes: bucketStats.totalBytes,
        totalMB: Number((bucketStats.totalBytes / (1024 * 1024)).toFixed(3)),
        totalGB: Number((bucketStats.totalBytes / (1024 * 1024 * 1024)).toFixed(4)),
        quotaBytes: bucketStats.quotaBytes,
        quotaGB: 10,
        usedPercent: Number(
          Math.min(100, (bucketStats.totalBytes / bucketStats.quotaBytes) * 100).toFixed(2)
        ),
        breakdown: bucketStats.breakdown,
      },
      database: {
        usedBytes: dbUsedBytes,
        usedMB: Number((dbUsedBytes / (1024 * 1024)).toFixed(2)),
        quotaBytes: SUPABASE_FREE_DB_BYTES,
        quotaMB: 500,
        usedPercent: Number(
          Math.min(100, (dbUsedBytes / SUPABASE_FREE_DB_BYTES) * 100).toFixed(2)
        ),
        rowCounts: {
          users: usersCount,
          tenants: tenantsCount,
          bills: billsCount,
          payments: paymentsCount,
          documents: documentsCount,
        },
      },
      recentFiles: rawItems.slice(0, 20),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/storage/stats]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load storage stats" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const { searchParams } = new URL(req.url);
    const source = searchParams.get("source");
    const id = searchParams.get("id");

    if (!source || !id) {
      return NextResponse.json({ error: "Missing source or id" }, { status: 400 });
    }

    if (source === "document") {
      const doc = await prisma.document.findUnique({ where: { id } });
      if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });
      await deleteFile(doc.storageKey);
      await prisma.document.delete({ where: { id } });
    } else if (source === "bill-qr") {
      const bill = await prisma.bill.findUnique({ where: { id } });
      if (!bill) return NextResponse.json({ error: "Bill not found" }, { status: 404 });
      await deleteFile(bill.paymentQrKey);
      await prisma.bill.update({ where: { id }, data: { paymentQrKey: null } });
    } else if (source === "payment-proof") {
      const payment = await prisma.payment.findUnique({ where: { id } });
      if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
      await deleteFile(payment.proofUrl);
      await prisma.payment.update({ where: { id }, data: { proofUrl: null } });
    } else if (source === "receipt") {
      const receipt = await prisma.receipt.findUnique({ where: { id } });
      if (!receipt) return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
      await deleteFile(receipt.pdfStorageKey);
      await prisma.receipt.update({
        where: { id },
        data: { pdfStorageKey: null, pdfSizeBytes: null },
      });
    } else {
      return NextResponse.json({ error: "Invalid source" }, { status: 400 });
    }

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "STORAGE_FILE_DELETED",
      entityType: source,
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}
