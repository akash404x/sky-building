import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { AuthError, recordAuditLog, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGalleryItems, type GalleryItem } from "@/lib/property";
import { deletePrivateFile, storePrivateFile } from "@/services/storage.service";

export async function GET() {
  try {
    await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const items = await getGalleryItems();
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load gallery" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const formData = await req.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();
    const subtitle = String(formData.get("subtitle") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only image files (PNG, JPEG, WEBP) are allowed in the gallery" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storePrivateFile({
      fileName: file.name,
      mimeType: file.type,
      buffer,
      folder: "gallery",
    });

    const items = await getGalleryItems();
    const newItem: GalleryItem = {
      id: crypto.randomUUID(),
      title: title || file.name,
      subtitle,
      storageKey: stored.storageKey,
      mimeType: file.type,
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
    };

    const nextItems = [newItem, ...items];
    await prisma.systemSetting.upsert({
      where: { key: "property_gallery" },
      create: {
        key: "property_gallery",
        value: nextItems as unknown as object,
        isSecret: false,
        updatedById: user.id,
      },
      update: {
        value: nextItems as unknown as object,
        updatedById: user.id,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "GALLERY_IMAGE_UPLOADED",
      entityType: "Gallery",
      entityId: newItem.id,
      newValue: { title: newItem.title, storageKey: newItem.storageKey },
    });

    return NextResponse.json({ ok: true, item: newItem }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing gallery item id" }, { status: 400 });
    }

    const items = await getGalleryItems();
    const target = items.find((i) => i.id === id);
    if (!target) {
      return NextResponse.json({ error: "Gallery item not found" }, { status: 404 });
    }

    await deletePrivateFile(target.storageKey);

    const nextItems = items.filter((i) => i.id !== id);
    await prisma.systemSetting.upsert({
      where: { key: "property_gallery" },
      create: {
        key: "property_gallery",
        value: nextItems as unknown as object,
        isSecret: false,
        updatedById: user.id,
      },
      update: {
        value: nextItems as unknown as object,
        updatedById: user.id,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "GALLERY_IMAGE_DELETED",
      entityType: "Gallery",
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
