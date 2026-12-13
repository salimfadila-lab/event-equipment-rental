import "server-only";
import { randomUUID } from "node:crypto";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

// Product/category images live in the `product-images` bucket on the same Neon branch as the database
// (declared in neon.ts, public read). The adapter reads AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY /
// AWS_ENDPOINT_URL_S3 / AWS_REGION, which `neon deploy` pulls into .env.local.
const BUCKET = "product-images";

export function hasStorage() {
  return Boolean(process.env.AWS_ENDPOINT_URL_S3 && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
}

let files: Files | undefined;
function bucket() {
  files ??= new Files({ adapter: neon({ bucket: BUCKET }) });
  return files;
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

/**
 * Uploads an image and returns its public URL (stored in image_url). Every upload gets a new key, so a
 * CDN or browser cache never serves a stale image and objects can be cached for a year.
 */
export async function uploadPublicImage(file: File): Promise<string> {
  const ext = EXT[file.type];
  if (!ext) throw new Error("UNSUPPORTED_IMAGE_TYPE");
  const key = `images/${randomUUID()}.${ext}`;
  await bucket().upload(key, file, { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" });
  return `${process.env.AWS_ENDPOINT_URL_S3!.replace(/\/$/, "")}/${BUCKET}/${key}`;
}
