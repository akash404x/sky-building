import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertTenantAccess, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { nextSequenceCode } from "@/lib/sequence";
import { storePrivateFile } from "@/services/storage.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT"]);
    const formData = await req.formData();

    const billId = String(formData.get("billId") ?? "");
    const amountPaise = Number(formData.get("amountPaise") ?? 0);
    const referenceNumber = String(formData.get("referenceNumber") ?? "").trim();
    const file = formData.get("file");

    if (!billId || !Number.isInteger(amountPaise) || amountPaise <= 0) {
      return NextResponse.json({ error: "Invalid bill or payment amount" }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a screenshot of your payment" },
        { status: 400 }
      );
    }

    const bill = await prisma.bill.findUnique({
      where: { id: billId },
      include: { tenant: true, room: true },
    });
    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    assertTenantAccess(user, bill.tenantId);

    if (bill.balancePaise <= 0) {
      return NextResponse.json({ error: "This bill is already settled" }, { status: 400 });
    }
    if (amountPaise > bill.balancePaise) {
      return NextResponse.json(
        { error: "Payment amount cannot exceed remaining balance" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storePrivateFile({
      fileName: file.name,
      mimeType: file.type,
      buffer,
      folder: "payment-screenshots",
    });

    const payment = await prisma.$transaction(async (tx) => {
      const paymentCode = await nextSequenceCode(tx, "SB-PAY");
      const created = await tx.payment.create({
        data: {
          paymentCode,
          tenantId: bill.tenantId,
          tenancyId: bill.tenancyId,
          billId: bill.id,
          amountPaise,
          method: "UPI",
          status: "PENDING",
          referenceNumber: referenceNumber || null,
          proofUrl: stored.storageKey,
          notes: "QR payment screenshot submitted by tenant — awaiting admin verification",
          recordedById: user.id,
          isDemo: false,
        },
      });

      const admins = await tx.user.findMany({
        where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, isActive: true },
        select: { id: true },
      });

      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((a) => ({
            userId: a.id,
            type: "PAYMENT_REMINDER",
            title: `Payment Verification Needed (${bill.room.roomNumber})`,
            body: `${bill.tenant.fullName} uploaded payment screenshot for ₹${(
              amountPaise / 100
            ).toLocaleString("en-IN")} (${paymentCode}).`,
            linkUrl: "/admin/payments",
          })),
        });
      }

      return created;
    });

    return NextResponse.json({ ok: true, payment }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Failed to submit payment proof";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
