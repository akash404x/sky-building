import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertTenantAccess, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPrivateFileSignedUrl, readPrivateFile } from "@/services/storage.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT"]);
    const { id } = await context.params;

    const payment = await prisma.payment.findUnique({
      where: { id },
      select: { tenantId: true, proofUrl: true },
    });
    if (!payment || !payment.proofUrl) {
      return NextResponse.json({ error: "Payment proof not found" }, { status: 404 });
    }

    assertTenantAccess(user, payment.tenantId);

    const signedUrl = await getPrivateFileSignedUrl(payment.proofUrl, 3600);
    if (signedUrl) {
      return NextResponse.redirect(signedUrl, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const buffer = await readPrivateFile(payment.proofUrl);
    const ext = payment.proofUrl.split(".").pop()?.toLowerCase();
    const contentType =
      ext === "pdf"
        ? "application/pdf"
        : ext === "jpg" || ext === "jpeg"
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
    return NextResponse.json({ error: "Failed to load payment proof" }, { status: 400 });
  }
}
