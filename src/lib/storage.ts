import "server-only";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const CONTENT_TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
export const KEY_PATTERN = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

// Any S3-compatible bucket (Cloudflare R2, AWS S3, MinIO, Supabase Storage) when S3_BUCKET is set.
// ponytail: falls back to local disk for dev / single-VPS deploys; serverless hosts (Vercel) need S3_*.
const bucket = process.env.S3_BUCKET;
const s3 = bucket
  ? new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
      },
    })
  : null;
const LOCAL_DIR = path.join(process.cwd(), ".uploads");

const typeOf = (key: string) => CONTENT_TYPES[key.split(".").pop() as keyof typeof CONTENT_TYPES];

export async function putFile(key: string, body: Uint8Array): Promise<void> {
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: typeOf(key) }));
    return;
  }
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, key), body);
}

/** Returns the file body, or null if missing. `key` must already match KEY_PATTERN. */
export async function getFile(key: string): Promise<{ body: BodyInit; type: string } | null> {
  try {
    if (s3) {
      const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      return res.Body ? { body: res.Body.transformToWebStream(), type: typeOf(key) } : null;
    }
    return { body: new Uint8Array(await readFile(path.join(LOCAL_DIR, key))), type: typeOf(key) };
  } catch {
    return null;
  }
}
