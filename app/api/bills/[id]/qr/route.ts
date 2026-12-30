import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertTenantAccess, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deletePrivateFile,
  getPrivateFileSignedUrl,
  readPrivateFile,
  storePrivateFile,
} from "@/services/storage.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const { id } = await context.params;

    const bill = await prisma.bill.findUnique({ where: { id } });
    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a QR image file" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "QR must be an image (PNG, JPEG, WEBP)" }, { status: 400 });
    }

    if (bill.paymentQrKey) {
      const otherRefs = await prisma.bill.count({
        where: { paymentQrKey: bill.paymentQrKey, id: { not: bill.id } },
      });
      if (otherRefs === 0) {
        await deletePrivateFile(bill.paymentQrKey);
      }
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storePrivateFile({
      fileName: file.name,
      mimeType: file.type,
      buffer,
      folder: "bills-qr",
    });

    await prisma.bill.update({
      where: { id: bill.id },
      data: { paymentQrKey: stored.storageKey },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "BILL_QR_UPLOADED",
        entityType: "Bill",
        entityId: bill.id,
        newValue: { billCode: bill.billCode, storageKey: stored.storageKey },
      },
    });

    return NextResponse.json({ ok: true, paymentQrKey: stored.storageKey });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Failed to upload QR";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT"]);
    const { id } = await context.params;

    const bill = await prisma.bill.findUnique({
      where: { id },
      select: { tenantId: true, paymentQrKey: true },
    });
    if (!bill || !bill.paymentQrKey) {
      return NextResponse.json({ error: "QR code not uploaded for this bill" }, { status: 404 });
    }

    assertTenantAccess(user, bill.tenantId);

    const signedUrl = await getPrivateFileSignedUrl(bill.paymentQrKey, 3600);
    if (signedUrl) {
      return NextResponse.redirect(signedUrl, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const buffer = await readPrivateFile(bill.paymentQrKey);
    const ext = bill.paymentQrKey.split(".").pop()?.toLowerCase();
    const contentType =
      ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : ext === "webp"
        ? "image/webp"
        : "image/png";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load QR image" }, { status: 400 });
  }
}
