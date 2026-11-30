"use server";

import { randomUUID } from "node:crypto";

import { getCurrentUser } from "./auth";
import { ALLOWED_IMAGE_TYPES, extensionForContentType } from "./images";
import { presignUpload, publicUrlForKey } from "./r2";

/**
 * Admin-only image upload orchestration. Returns a presigned PUT URL so the
 * browser uploads directly to R2, plus the resulting public URL to store on the
 * product. The actual `imageUrl` persistence happens in the existing
 * `createProduct` / `updateProduct` actions.
 */

export type ImageUploadRequest =
  | { ok: true; uploadUrl: string; publicUrl: string }
  | { ok: false; error: string };

export async function requestImageUpload(
  contentType: string
): Promise<ImageUploadRequest> {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") {
    return { ok: false, error: "You are not authorized to perform this action." };
  }

  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    return { ok: false, error: "Only JPEG, PNG and WebP images are supported." };
  }

  const key = `products/${randomUUID()}.${extensionForContentType(contentType)}`;

  try {
    const uploadUrl = await presignUpload(key, contentType);
    const publicUrl = publicUrlForKey(key);
    return { ok: true, uploadUrl, publicUrl };
  } catch {
    return { ok: false, error: "Image upload is not configured on the server." };
  }
}
