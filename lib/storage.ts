import fs from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";

export const R2_FREE_TIER_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB

export type StoragePrefix =
  | "bills-qr/"
  | "payment-screenshots/"
  | "tenant-documents/"
  | "receipts/"
  | "other/";

export interface BucketStats {
  provider: "r2" | "supabase" | "local";
  bucketName: string;
  totalObjects: number;
  totalBytes: number;
  quotaBytes: number;
  breakdown: Record<
    "bills-qr" | "payment-screenshots" | "tenant-documents" | "receipts" | "other",
    { count: number; bytes: number }
  >;
}

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadFile(mimeType: string, sizeBytes: number) {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error("Unsupported file type. Allowed: PDF, JPEG, PNG, WEBP");
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new Error("File size must be between 1 byte and 10 MB");
  }
}

function getR2Client(): { client: S3Client; bucket: string } {
  const env = getEnv();
  if (!env.R2_ACCOUNT_ID || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY || !env.R2_BUCKET_NAME) {
    throw new Error("Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME) are not configured");
  }
  const endpoint = env.R2_ENDPOINT || `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  const client = new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
  return { client, bucket: env.R2_BUCKET_NAME };
}

function classifyKey(key: string): "bills-qr" | "payment-screenshots" | "tenant-documents" | "receipts" | "other" {
  if (key.startsWith("bills-qr/")) return "bills-qr";
  if (key.startsWith("payment-screenshots/")) return "payment-screenshots";
  if (key.startsWith("tenant-documents/")) return "tenant-documents";
  if (key.startsWith("receipts/")) return "receipts";
  return "other";
}

export async function uploadFile(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}): Promise<{ key: string; provider: "r2" | "supabase" | "local" }> {
  const env = getEnv();

  if (env.STORAGE_PROVIDER === "r2") {
    const { client, bucket } = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: params.key,
        Body: params.body,
        ContentType: params.contentType,
      })
    );
    return { key: params.key, provider: "r2" };
  }

  if (
    env.STORAGE_PROVIDER === "supabase" &&
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    const { error } = await supabase.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .upload(params.key, params.body, {
        contentType: params.contentType,
        upsert: true,
      });
    if (error) {
      throw new Error(`Supabase storage upload failed: ${error.message}`);
    }
    return { key: params.key, provider: "supabase" };
  }

  const baseDir = path.resolve(process.cwd(), ".local-storage");
  const fullPath = path.resolve(baseDir, params.key);
  if (!fullPath.startsWith(baseDir)) {
    throw new Error("Invalid storage key path");
  }
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, params.body);
  return { key: params.key, provider: "local" };
}

export async function getSignedDownloadUrl(
  key: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  const env = getEnv();

  if (env.STORAGE_PROVIDER === "r2") {
    const { client, bucket } = getR2Client();
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
  }

  if (
    env.STORAGE_PROVIDER === "supabase" &&
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    const { data, error } = await supabase.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .createSignedUrl(key, expiresInSeconds);
    if (error) return null;
    return data.signedUrl;
  }

  return null;
}

export async function readFileBuffer(key: string): Promise<Buffer> {
  const env = getEnv();

  if (env.STORAGE_PROVIDER === "r2") {
    const { client, bucket } = getR2Client();
    const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!res.Body) throw new Error("Object body is empty");
    const bytes = await res.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  if (
    env.STORAGE_PROVIDER === "supabase" &&
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    const { data, error } = await supabase.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .download(key);
    if (error || !data) throw new Error("File not found in storage");
    return Buffer.from(await data.arrayBuffer());
  }

  const baseDir = path.resolve(process.cwd(), ".local-storage");
  const resolved = path.resolve(baseDir, key);
  if (!resolved.startsWith(baseDir)) {
    throw new Error("Invalid storage path");
  }
  return fs.readFile(resolved);
}

export async function deleteFile(key: string | null | undefined): Promise<void> {
  if (!key) return;
  const env = getEnv();

  if (env.STORAGE_PROVIDER === "r2") {
    const { client, bucket } = getR2Client();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return;
  }

  if (
    env.STORAGE_PROVIDER === "supabase" &&
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
    await supabase.storage.from(env.SUPABASE_STORAGE_BUCKET).remove([key]);
    return;
  }

  const baseDir = path.resolve(process.cwd(), ".local-storage");
  const resolved = path.resolve(baseDir, key);
  if (resolved.startsWith(baseDir)) {
    await fs.rm(resolved, { force: true }).catch(() => {});
  }
}

async function listLocalFiles(
  dirPath: string,
  baseDir: string
): Promise<Array<{ key: string; size: number }>> {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const results: Array<{ key: string; size: number }> = [];
    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        results.push(...(await listLocalFiles(full, baseDir)));
      } else {
        const stat = await fs.stat(full);
        const rel = path.relative(baseDir, full).replace(/\\/g, "/");
        results.push({ key: rel, size: stat.size });
      }
    }
    return results;
  } catch {
    return [];
  }
}

export async function getBucketStats(): Promise<BucketStats> {
  const env = getEnv();
  const breakdown: BucketStats["breakdown"] = {
    "bills-qr": { count: 0, bytes: 0 },
    "payment-screenshots": { count: 0, bytes: 0 },
    "tenant-documents": { count: 0, bytes: 0 },
    receipts: { count: 0, bytes: 0 },
    other: { count: 0, bytes: 0 },
  };

  let totalObjects = 0;
  let totalBytes = 0;

  if (env.STORAGE_PROVIDER === "r2") {
    const { client, bucket } = getR2Client();
    let continuationToken: string | undefined;

    do {
      const res = await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          ContinuationToken: continuationToken,
        })
      );

      for (const obj of res.Contents ?? []) {
        const size = obj.Size ?? 0;
        const cat = classifyKey(obj.Key ?? "");
        breakdown[cat].count += 1;
        breakdown[cat].bytes += size;
        totalObjects += 1;
        totalBytes += size;
      }

      continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
    } while (continuationToken);

    return {
      provider: "r2",
      bucketName: bucket,
      totalObjects,
      totalBytes,
      quotaBytes: R2_FREE_TIER_BYTES,
      breakdown,
    };
  }

  // Local fallback stats
  const baseDir = path.resolve(process.cwd(), ".local-storage");
  const files = await listLocalFiles(baseDir, baseDir);
  for (const f of files) {
    const cat = classifyKey(f.key);
    breakdown[cat].count += 1;
    breakdown[cat].bytes += f.size;
    totalObjects += 1;
    totalBytes += f.size;
  }

  return {
    provider: env.STORAGE_PROVIDER === "supabase" ? "supabase" : "local",
    bucketName: env.STORAGE_PROVIDER === "supabase" ? env.SUPABASE_STORAGE_BUCKET : ".local-storage",
    totalObjects,
    totalBytes,
    quotaBytes: R2_FREE_TIER_BYTES,
    breakdown,
  };
}
