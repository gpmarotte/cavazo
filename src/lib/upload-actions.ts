"use server";

import { randomUUID } from "node:crypto";

import { getCurrentUser } from "./auth";
import { ALLOWED_IMAGE_TYPES, extensionForContentType } from "./images";
import { presignUpload, publicUrlForKey } from "./r2";
import { getCurrentStore } from "./store";

/**
 * Admin-only image upload orchestration. Returns a presigned PUT URL so the
 * browser uploads directly to R2, plus the resulting public URL to store on the
 * product. The actual `imageUrl` persistence happens in the existing
 * `createProduct` / `updateProduct` actions.
 */

export type ImageUploadRequest =
  | { ok: true; uploadUrl: string; publicUrl: string }
  | { ok: false; error: string };

const STORE_ASSET_KINDS = ["logo", "favicon", "hero"] as const;
export type StoreAssetKind = (typeof STORE_ASSET_KINDS)[number];

export async function requestImageUpload(
  contentType: string
): Promise<ImageUploadRequest> {
  const user = await getCurrentUser();
  if (user?.role !== "STORE_ADMIN") {
    return { ok: false, error: "unauthorized" };
  }

  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    return { ok: false, error: "unsupportedImageType" };
  }

  const key = `products/${randomUUID()}.${extensionForContentType(contentType)}`;

  try {
    const uploadUrl = await presignUpload(key, contentType);
    const publicUrl = publicUrlForKey(key);
    return { ok: true, uploadUrl, publicUrl };
  } catch {
    return { ok: false, error: "uploadNotConfigured" };
  }
}

/**
 * Presigns an upload for a store-branding asset (logo/favicon/hero). Keys are
 * namespaced per store (`store-<id>/<kind>/...`) so assets never collide across
 * tenants.
 */
export async function requestStoreAssetUpload(
  kind: StoreAssetKind,
  contentType: string
): Promise<ImageUploadRequest> {
  const user = await getCurrentUser();
  const store = await getCurrentStore();
  if (user?.role !== "STORE_ADMIN" || !store || user.storeId !== store.id) {
    return { ok: false, error: "unauthorized" };
  }

  if (!STORE_ASSET_KINDS.includes(kind)) {
    return { ok: false, error: "unsupportedImageType" };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    return { ok: false, error: "unsupportedImageType" };
  }

  const key = `store-${store.id}/${kind}/${randomUUID()}.${extensionForContentType(contentType)}`;

  try {
    const uploadUrl = await presignUpload(key, contentType);
    const publicUrl = publicUrlForKey(key);
    return { ok: true, uploadUrl, publicUrl };
  } catch {
    return { ok: false, error: "uploadNotConfigured" };
  }
}
