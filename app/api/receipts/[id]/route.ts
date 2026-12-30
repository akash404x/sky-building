import { NextRequest, NextResponse } from "next/server";
import { AuthError, assertTenantAccess, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateReceiptPDF } from "@/services/receipt.service";
import { getPrivateFileSignedUrl } from "@/services/storage.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT"]);
    const { id } = await context.params;

    const receipt = await prisma.receipt.findUnique({
      where: { id },
      select: { id: true, receiptCode: true, tenantId: true, pdfStorageKey: true },
    });
    if (!receipt) {
      return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
    }

    assertTenantAccess(user, receipt.tenantId);

    if (receipt.pdfStorageKey) {
      const signedUrl = await getPrivateFileSignedUrl(receipt.pdfStorageKey, 3600);
      if (signedUrl) {
        return NextResponse.redirect(signedUrl, {
          headers: { "Cache-Control": "no-store" },
        });
      }
    }

    const pdfBuffer = await generateReceiptPDF(receipt.id);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${receipt.receiptCode}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Failed to generate receipt";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
