import { NextRequest, NextResponse } from "next/server";
import { getGalleryItems } from "@/lib/property";
import { getPrivateFileSignedUrl, readPrivateFile } from "@/services/storage.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const items = await getGalleryItems();
    const item = items.find((i) => i.id === id);
    if (!item) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    const signedUrl = await getPrivateFileSignedUrl(item.storageKey, 3600);
    if (signedUrl) {
      return NextResponse.redirect(signedUrl, {
        headers: { "Cache-Control": "public, max-age=300" },
      });
    }

    const buffer = await readPrivateFile(item.storageKey);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": item.mimeType || "image/jpeg",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load image" }, { status: 404 });
  }
}
