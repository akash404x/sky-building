import crypto from "node:crypto";
import {
  deleteFile,
  getSignedDownloadUrl,
  readFileBuffer,
  uploadFile,
  validateUploadFile,
} from "@/lib/storage";

export { validateUploadFile };

export async function storePrivateFile(params: {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  folder: string;
}): Promise<{ storageKey: string; provider: "r2" | "local" | "supabase" }> {
  validateUploadFile(params.mimeType, params.buffer.byteLength);
  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const cleanFolder = params.folder.replace(/^\/+|\/+$/g, "");
  const storageKey = `${cleanFolder}/${crypto.randomUUID()}_${safeName}`;

  const res = await uploadFile({
    key: storageKey,
    body: params.buffer,
    contentType: params.mimeType,
  });

  return { storageKey: res.key, provider: res.provider };
}

export async function readPrivateFile(storageKey: string): Promise<Buffer> {
  return readFileBuffer(storageKey);
}

export async function getPrivateFileSignedUrl(
  storageKey: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  return getSignedDownloadUrl(storageKey, expiresInSeconds);
}

export async function deletePrivateFile(storageKey: string | null | undefined): Promise<void> {
  return deleteFile(storageKey);
}
