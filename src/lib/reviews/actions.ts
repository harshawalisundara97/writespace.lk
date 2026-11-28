"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { BLOCKED_MESSAGE, isCustomerBlocked } from "@/lib/auth/blocked";
import {
  MAX_REVIEW_PHOTO_BYTES, MAX_REVIEW_PHOTOS, REVIEW_MEDIA_BUCKET, photoSlot, reviewPhotoPath,
  sniffImageType, validateReviewPhotos, type ReviewPhotoType,
} from "@/lib/reviews/media";

const schema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional().or(z.literal("")),
  body: z.string().max(2000).optional().or(z.literal("")),
  slug: z.string(),
  photos: z.array(z.object({ type: z.string(), size: z.number() })).max(MAX_REVIEW_PHOTOS).default([]),
});

export type SubmitReviewResult = {
  ok: boolean; error?: string; pending?: boolean;
  /** Present when photos were declared: upload each file to its signed URL, then call finalizeReviewPhotos. */
  reviewId?: string; uploads?: { path: string; token: string }[];
};

// Photos can only be attached shortly after the review is written (the upload step).
const FINALIZE_WINDOW_MS = 60 * 60 * 1000;

export async function submitReview(raw: unknown): Promise<SubmitReviewResult> {
  if (!hasSupabase()) return { ok: false, error: "Reviews need a connected backend (demo mode)." };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review" };
  const r = parsed.data;
  const photoError = validateReviewPhotos(r.photos);
  if (photoError) return { ok: false, error: photoError };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in to leave a review." };
  if (await isCustomerBlocked(user.id)) return { ok: false, error: BLOCKED_MESSAGE };

  // RLS: a customer may insert a review for themselves. Starts unapproved (moderation).
  // The id is generated here because RLS hides unapproved rows from a RETURNING select.
  const id = crypto.randomUUID();
  const { error } = await supabase.from("reviews").insert({
    id, product_id: r.productId, customer_id: user.id, rating: r.rating,
    title: r.title || null, body: r.body || null, is_approved: false,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "You’ve already reviewed this product." };
    return { ok: false, error: error.message };
  }
  revalidatePath(`/products/${r.slug}`);
  if (r.photos.length === 0) return { ok: true, pending: true };

  // Signed upload URLs: the browser sends the files straight to the private bucket (keeps
  // large photos off the server-action body). The bucket enforces type + 5 MB as well.
  const db = createAdminClient();
  const uploads: { path: string; token: string }[] = [];
  for (const [i, p] of r.photos.entries()) {
    const path = reviewPhotoPath(id, i, p.type as ReviewPhotoType, crypto.randomUUID());
    const { data, error: urlError } = await db.storage.from(REVIEW_MEDIA_BUCKET).createSignedUploadUrl(path);
    if (urlError || !data) return { ok: true, pending: true, error: "Your review was saved, but photos couldn’t be uploaded." };
    uploads.push({ path, token: data.token });
  }
  return { ok: true, pending: true, reviewId: id, uploads };
}

/** After the browser uploaded the photos: check each stored object and record it on the review. */
export async function finalizeReviewPhotos(reviewId: string, slug: string): Promise<{ ok: boolean; error?: string; saved?: number; rejected?: number }> {
  if (!hasSupabase()) return { ok: false, error: "Reviews need a connected backend (demo mode)." };
  if (!z.string().uuid().safeParse(reviewId).success) return { ok: false, error: "Invalid review" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in." };

  const db = createAdminClient();
  const { data: review } = await db.from("reviews").select("id,customer_id,is_approved,created_at").eq("id", reviewId).maybeSingle();
  if (!review || review.customer_id !== user.id) return { ok: false, error: "Review not found." };
  if (review.is_approved || Date.now() - new Date(review.created_at as string).getTime() > FINALIZE_WINDOW_MS) {
    return { ok: false, error: "Photos can only be added while the review is new and pending." };
  }
  const { count } = await db.from("review_media").select("id", { count: "exact", head: true }).eq("review_id", reviewId);
  if ((count ?? 0) > 0) return { ok: true, saved: count ?? 0, rejected: 0 };

  const bucket = db.storage.from(REVIEW_MEDIA_BUCKET);
  const { data: objects, error: listError } = await bucket.list(reviewId, { limit: 20 });
  if (listError) return { ok: false, error: listError.message };

  const rows: { review_id: string; path: string; content_type: ReviewPhotoType; size_bytes: number; position: number }[] = [];
  const reject: string[] = [];
  for (const o of (objects ?? []).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = `${reviewId}/${o.name}`;
    const slot = photoSlot(o.name);
    if (slot === null || rows.some((x) => x.position === slot)) { reject.push(path); continue; }
    const { data: blob } = await bucket.download(path);
    const bytes = blob ? new Uint8Array(await blob.arrayBuffer()) : new Uint8Array();
    const type = sniffImageType(bytes);
    if (!type || bytes.length === 0 || bytes.length > MAX_REVIEW_PHOTO_BYTES) { reject.push(path); continue; }
    rows.push({ review_id: reviewId, path, content_type: type, size_bytes: bytes.length, position: slot });
  }
  if (reject.length) await bucket.remove(reject);
  if (rows.length) {
    const { error } = await db.from("review_media").insert(rows);
    if (error) {
      await bucket.remove(rows.map((x) => x.path));
      return { ok: false, error: error.message };
    }
  }
  revalidatePath(`/products/${slug}`);
  return { ok: true, saved: rows.length, rejected: reject.length };
}

/** Mark / unmark a review as helpful (one vote per customer; not your own review). */
export async function toggleHelpfulVote(reviewId: string, slug: string): Promise<{ ok: boolean; error?: string; voted?: boolean; helpful?: number }> {
  if (!hasSupabase()) return { ok: false, error: "Helpful votes need a connected backend (demo mode)." };
  if (!z.string().uuid().safeParse(reviewId).success) return { ok: false, error: "Invalid review" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in to vote." };
  if (await isCustomerBlocked(user.id)) return { ok: false, error: BLOCKED_MESSAGE };

  const { data: existing } = await supabase.from("review_votes").select("review_id")
    .eq("review_id", reviewId).eq("customer_id", user.id).maybeSingle();
  let voted: boolean;
  if (existing) {
    const { error } = await supabase.from("review_votes").delete().eq("review_id", reviewId).eq("customer_id", user.id);
    if (error) return { ok: false, error: error.message };
    voted = false;
  } else {
    const { error } = await supabase.from("review_votes").insert({ review_id: reviewId, customer_id: user.id });
    if (error && error.code !== "23505") {
      // RLS refuses own reviews and unapproved ones.
      return { ok: false, error: error.code === "42501" ? "You can’t vote on your own review." : error.message };
    }
    voted = true;
  }
  const { data: row } = await supabase.from("reviews").select("helpful_count").eq("id", reviewId).maybeSingle();
  revalidatePath(`/products/${slug}`);
  return { ok: true, voted, helpful: (row?.helpful_count as number | undefined) ?? 0 };
}
