import { NextRequest, NextResponse } from "next/server";
import { AuthError, isAdminRole, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPrivateFileSignedUrl, readPrivateFile } from "@/services/storage.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT"]);
    const { id } = await context.params;

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    if (!isAdminRole(user.role)) {
      if (!doc.tenantId || doc.tenantId !== user.tenantId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const signedUrl = await getPrivateFileSignedUrl(doc.storageKey, 3600);
    if (signedUrl) {
      return NextResponse.redirect(signedUrl, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const buffer = await readPrivateFile(doc.storageKey);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `attachment; filename="${doc.fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to download document" }, { status: 400 });
  }
}
