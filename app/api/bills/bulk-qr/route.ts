import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storePrivateFile } from "@/services/storage.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const formData = await req.formData();
    const file = formData.get("file");
    const billingPeriod = String(formData.get("billingPeriod") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a QR image file" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "QR must be an image (PNG, JPEG, WEBP)" }, { status: 400 });
    }

    const where =
      billingPeriod && billingPeriod !== "ALL_UNPAID"
        ? {
            billingPeriod,
            status: { notIn: ["CANCELLED" as const] },
          }
        : {
            status: { in: ["DRAFT" as const, "PUBLISHED" as const, "UNPAID" as const, "PARTIALLY_PAID" as const, "OVERDUE" as const] },
          };

    const matchingCount = await prisma.bill.count({ where });
    if (matchingCount === 0) {
      return NextResponse.json(
        { error: "No matching bills found to apply this QR code." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storePrivateFile({
      fileName: `bulk-${file.name}`,
      mimeType: file.type,
      buffer,
      folder: "bills-qr",
    });

    const updated = await prisma.bill.updateMany({
      where,
      data: { paymentQrKey: stored.storageKey },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "BULK_BILL_QR_UPLOADED",
        entityType: "Bill",
        entityId: billingPeriod || "ALL_UNPAID",
        newValue: {
          scope: billingPeriod || "ALL_UNPAID",
          updatedCount: updated.count,
          storageKey: stored.storageKey,
        },
      },
    });

    return NextResponse.json({
      ok: true,
      updatedCount: updated.count,
      paymentQrKey: stored.storageKey,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Failed to upload bulk QR";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
