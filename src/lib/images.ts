/**
 * Shared image-upload constants and helpers. Pure and framework-agnostic so it
 * can be imported from both server (upload action) and client (dropzone) code.
 */

/** Allowed image MIME types for uploads. */
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

/** Maximum accepted file size (5 MB). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Maps a MIME type to the file extension used in the R2 object key. */
export function extensionForContentType(contentType: string): string {
  switch (contentType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "bin";
  }
}
