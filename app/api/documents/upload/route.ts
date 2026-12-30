import { NextRequest, NextResponse } from "next/server";
import { DocumentCategory } from "@prisma/client";
import { AuthError, isAdminRole, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storePrivateFile } from "@/services/storage.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT", "STAFF"]);
    const formData = await req.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();
    const category = String(formData.get("category") ?? "TENANT_DOCUMENT") as DocumentCategory;
    const tenantId = formData.get("tenantId") ? String(formData.get("tenantId")) : user.tenantId ?? null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!isAdminRole(user.role) && tenantId && tenantId !== user.tenantId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const folder =
      category === "TENANT_DOCUMENT" || category === "RENTAL_AGREEMENT"
        ? "tenant-documents"
        : category === "PAYMENT_RECEIPT"
        ? "receipts"
        : "other";

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storePrivateFile({
      fileName: file.name,
      mimeType: file.type,
      buffer,
      folder,
    });

    const doc = await prisma.document.create({
      data: {
        title: title || file.name,
        category,
        tenantId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        storageKey: stored.storageKey,
        uploadedById: user.id,
      },
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
