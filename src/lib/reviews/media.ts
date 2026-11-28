// Review photo rules (CUST-07, decided 2026-11-27). Pure — used by the review form (client)
// and the server actions, so both enforce the same limits.

export const REVIEW_MEDIA_BUCKET = "review-media";
export const MAX_REVIEW_PHOTOS = 3;
export const MAX_REVIEW_PHOTO_BYTES = 5 * 1024 * 1024;
export const REVIEW_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ReviewPhotoType = (typeof REVIEW_PHOTO_TYPES)[number];

const EXT: Record<ReviewPhotoType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export interface PhotoMeta { type: string; size: number }

export function isReviewPhotoType(t: string): t is ReviewPhotoType {
  return (REVIEW_PHOTO_TYPES as readonly string[]).includes(t);
}

/** First problem with a set of photos, or null when they're all acceptable. */
export function validateReviewPhotos(photos: PhotoMeta[]): string | null {
  if (photos.length > MAX_REVIEW_PHOTOS) return `Up to ${MAX_REVIEW_PHOTOS} photos per review.`;
  for (const p of photos) {
    if (!isReviewPhotoType(p.type)) return "Photos must be JPEG, PNG or WebP.";
    if (!Number.isFinite(p.size) || p.size <= 0) return "That photo looks empty.";
    if (p.size > MAX_REVIEW_PHOTO_BYTES) return "Each photo must be 5 MB or smaller.";
  }
  return null;
}

/** Storage path for photo `index` of a review. The extension comes from the type, never the file name. */
export function reviewPhotoPath(reviewId: string, index: number, type: ReviewPhotoType, nonce: string): string {
  return `${reviewId}/${index}-${nonce}.${EXT[type]}`;
}

/** Photo slot (0..2) encoded in a stored object's file name, or null if it isn't one we issued. */
export function photoSlot(fileName: string): number | null {
  const m = /^([0-2])-[0-9a-f-]{8,64}\.(jpg|png|webp)$/.exec(fileName);
  return m ? Number(m[1]) : null;
}

/** Detect the real image type from the file's first bytes (don't trust the browser's label). */
export function sniffImageType(b: Uint8Array): ReviewPhotoType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47
      && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46
      && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}
