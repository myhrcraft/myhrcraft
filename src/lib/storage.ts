import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// Where private files live, in order of preference:
//   1. Supabase Storage, a private bucket reached with the server-only service role key (Vercel).
//   2. Amazon S3 (EC2, where the SDK picks up the instance role, so no access keys are stored).
//   3. The local disk, for work on this computer only. Vercel's disk is read-only and wiped, so never there.
const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const SUPABASE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "hrcraft-private";
const useSupabase = Boolean(supabaseUrl && supabaseKey);

const bucket = process.env.S3_BUCKET;
const s3 = !useSupabase && bucket ? new S3Client({ region: process.env.S3_REGION }) : null;
const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";
const diskAllowed = !process.env.VERCEL;

export function storageBackend(): "supabase" | "s3" | "disk" | "none" {
  if (useSupabase) return "supabase";
  if (s3) return "s3";
  return diskAllowed ? "disk" : "none";
}

// Keys are made by saveUpload from fixed folder names, ids and a UUID; each part is still encoded.
const objectUrl = (key: string) =>
  `${supabaseUrl}/storage/v1/object/${SUPABASE_BUCKET}/${key.split("/").map(encodeURIComponent).join("/")}`;
const supabaseHeaders = () => ({ authorization: `Bearer ${supabaseKey}`, apikey: supabaseKey ?? "" });

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx", ".xls", ".xlsx", ".png", ".jpg", ".jpeg", ".txt"]);

const CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".txt": "text/plain; charset=utf-8",
};

export class UploadError extends Error {}

/** Stores a private file and returns its key. Returns null when no file was chosen. */
export async function saveUpload(file: FormDataEntryValue | null, folder: string): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("File is larger than 10 MB");
  const extension = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(extension)) throw new UploadError("This file type is not allowed");

  const backend = storageBackend();
  if (backend === "none") {
    console.error("[storage] no file storage is set up; set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
    throw new UploadError("File uploads are not available right now");
  }

  const key = `${folder}/${randomUUID()}${extension}`;
  const body = Buffer.from(await file.arrayBuffer());
  if (backend === "supabase") {
    const response = await fetch(objectUrl(key), {
      method: "POST",
      headers: { ...supabaseHeaders(), "content-type": CONTENT_TYPES[extension], "x-upsert": "false" },
      body: new Uint8Array(body),
    });
    if (!response.ok) {
      console.error(`[storage] Supabase upload failed: ${response.status} ${await response.text().catch(() => "")}`);
      throw new UploadError("The file could not be saved. Please try again.");
    }
  } else if (s3) {
    await s3.send(
      new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: CONTENT_TYPES[extension] }),
    );
  } else {
    const target = path.join(/*turbopackIgnore: true*/ uploadDir, key);
    await mkdir(/*turbopackIgnore: true*/ path.dirname(target), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ target, body);
  }
  return key;
}

export async function readUpload(key: string): Promise<{ body: Buffer; contentType: string } | null> {
  const extension = path.extname(key).toLowerCase();
  const contentType = CONTENT_TYPES[extension] ?? "application/octet-stream";
  try {
    if (useSupabase) {
      const response = await fetch(objectUrl(key), { headers: supabaseHeaders(), cache: "no-store" });
      if (!response.ok) return null;
      return { body: Buffer.from(await response.arrayBuffer()), contentType };
    }
    if (s3) {
      const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      const bytes = await result.Body?.transformToByteArray();
      return bytes ? { body: Buffer.from(bytes), contentType } : null;
    }
    if (!diskAllowed) return null;
    // The ignore comments stop the bundler from tracing the whole project into the server build.
    const root = path.resolve(/*turbopackIgnore: true*/ uploadDir);
    const target = path.resolve(/*turbopackIgnore: true*/ root, key);
    if (!target.startsWith(root + path.sep)) return null;
    return { body: await readFile(/*turbopackIgnore: true*/ target), contentType };
  } catch {
    return null;
  }
}
