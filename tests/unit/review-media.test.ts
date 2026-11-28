import { describe, expect, it } from "vitest";
import {
  MAX_REVIEW_PHOTO_BYTES, photoSlot, reviewPhotoPath, sniffImageType, validateReviewPhotos,
} from "@/lib/reviews/media";
import { sortReviews, type ReviewView } from "@/lib/reviews/types";
import { demoProductReviews } from "@/lib/demo/data";

const jpg = { type: "image/jpeg", size: 1000 };

describe("review photo rules (CUST-07)", () => {
  it("accepts up to 3 JPEG/PNG/WebP photos of ≤ 5 MB", () => {
    expect(validateReviewPhotos([])).toBeNull();
    expect(validateReviewPhotos([jpg, { type: "image/png", size: 10 }, { type: "image/webp", size: MAX_REVIEW_PHOTO_BYTES }])).toBeNull();
  });
  it("rejects a 4th photo, other types, empty and oversize files", () => {
    expect(validateReviewPhotos([jpg, jpg, jpg, jpg])).toMatch(/Up to 3/);
    expect(validateReviewPhotos([{ type: "image/gif", size: 10 }])).toMatch(/JPEG, PNG or WebP/);
    expect(validateReviewPhotos([{ type: "image/heic", size: 10 }])).toMatch(/JPEG, PNG or WebP/);
    expect(validateReviewPhotos([{ type: "image/png", size: 0 }])).toMatch(/empty/);
    expect(validateReviewPhotos([{ type: "image/png", size: MAX_REVIEW_PHOTO_BYTES + 1 }])).toMatch(/5 MB/);
  });
  it("builds paths from the type, and reads the slot back", () => {
    const id = "11111111-2222-3333-4444-555555555555";
    const nonce = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
    const path = reviewPhotoPath(id, 2, "image/webp", nonce);
    expect(path).toBe(`${id}/2-${nonce}.webp`);
    expect(photoSlot(path.split("/")[1])).toBe(2);
    expect(photoSlot(`0-${nonce}.jpg`)).toBe(0);
  });
  it("photoSlot ignores names we never issue", () => {
    expect(photoSlot(`3-aaaaaaaa.jpg`)).toBeNull();          // only slots 0..2
    expect(photoSlot(`0-aaaaaaaa.gif`)).toBeNull();
    expect(photoSlot(`evil.html`)).toBeNull();
    expect(photoSlot(`0-aaaaaaaa.jpg.html`)).toBeNull();
  });
  it("sniffs the real type from magic bytes", () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
    expect(sniffImageType(webp)).toBe("image/webp");
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImageType(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBeNull(); // GIF
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe("sortReviews", () => {
  const r = (id: string, helpful: number, created_at: string): ReviewView => ({
    id, helpful, created_at, rating: 5, title: null, body: null, author: "x", verified: true, photos: [],
  });
  const items = [r("a", 1, "2026-11-01"), r("b", 5, "2026-10-01"), r("c", 1, "2026-11-20"), r("d", 0, "2026-11-25")];
  it("most helpful first, ties newest first", () => {
    expect(sortReviews(items, "helpful").map((x) => x.id)).toEqual(["b", "c", "a", "d"]);
  });
  it("newest first", () => {
    expect(sortReviews(items, "recent").map((x) => x.id)).toEqual(["d", "c", "a", "b"]);
  });
  it("does not mutate the input", () => {
    sortReviews(items, "helpful");
    expect(items.map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("demo reviews", () => {
  it("carry helpful counts and at most 3 photos", () => {
    const all = ["p1", "p2", "p3", "p4", "p6"].flatMap(demoProductReviews);
    expect(all.some((x) => x.photos.length > 0)).toBe(true);
    expect(all.every((x) => x.photos.length <= 3 && x.helpful >= 0)).toBe(true);
  });
});
