import "server-only";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Cloudflare R2 client. R2 exposes an S3-compatible API, so we point the AWS
 * SDK at the R2 endpoint and presign direct PUT uploads. The browser uploads
 * the bytes straight to R2 (no Vercel function bandwidth), and the object is
 * then served from the public bucket URL.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

let client: S3Client | undefined;

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${required("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: required("R2_ACCESS_KEY_ID"),
        secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
      },
    });
  }
  return client;
}

/**
 * Returns a presigned PUT URL for the given object key. The uploader must send
 * the same `contentType` (it is part of the signed headers).
 */
export async function presignUpload(
  key: string,
  contentType: string
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: required("R2_BUCKET_NAME"),
    Key: key,
    ContentType: contentType,
  });

  return getSignedUrl(getClient(), command, { expiresIn: 60 * 15 }); // 15 minutes
}

/**
 * The public URL an object is served from (public r2.dev bucket).
 */
export function publicUrlForKey(key: string): string {
  const base = required("R2_PUBLIC_URL").replace(/\/+$/, "");
  return `${base}/${key}`;
}
