import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { REVIEW_MEDIA_BUCKET } from "@/lib/reviews/media";
import type { ReviewView } from "@/lib/reviews/types";

const SIGNED_URL_SECONDS = 60 * 60;

/** Signed URLs for private review photos, keyed by storage path. */
export async function signReviewPhotos(paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (paths.length === 0) return out;
  const { data } = await createAdminClient().storage.from(REVIEW_MEDIA_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  for (const s of data ?? []) if (s.path && s.signedUrl) out.set(s.path, s.signedUrl);
  return out;
}

export async function getProductReviews(productId: string): Promise<ReviewView[]> {
  // The public preview shows no sample reviews to shoppers (WS-003); staff moderation still does.
  if (!hasSupabase()) return [];
  const supabase = await createClient();
  const [{ data }, { data: { user } }] = await Promise.all([
    supabase
      .from("reviews")
      .select("id,customer_id,rating,title,body,created_at,helpful_count,verified,author_name,media:review_media(path,position)")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("helpful_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.auth.getUser(),
  ]);
  type Row = {
    id: string; customer_id: string; rating: number; title: string | null; body: string | null; created_at: string;
    helpful_count: number; verified: boolean; author_name: string | null; media: { path: string; position: number }[] | null;
  };
  const rows = (data ?? []) as unknown as Row[];
  const ids = rows.map((r) => r.id);
  const [signed, votes] = await Promise.all([
    signReviewPhotos(rows.flatMap((r) => (r.media ?? []).map((m) => m.path))),
    user && ids.length
      ? supabase.from("review_votes").select("review_id").eq("customer_id", user.id).in("review_id", ids).then((x) => x.data ?? [])
      : Promise.resolve([] as { review_id: string }[]),
  ]);
  const voted = new Set(votes.map((v) => v.review_id));
  return rows.map((r) => ({
    id: r.id, rating: r.rating, title: r.title, body: r.body,
    // Stored on insert (AUD-03): other customers' rows are hidden by `customers` RLS.
    author: r.author_name ?? "Customer", created_at: r.created_at, verified: Boolean(r.verified),
    helpful: r.helpful_count ?? 0,
    photos: [...(r.media ?? [])].sort((a, b) => a.position - b.position)
      .map((m) => signed.get(m.path)).filter((u): u is string => Boolean(u)).map((url) => ({ url })),
    votedByMe: voted.has(r.id),
    mine: user?.id === r.customer_id,
  }));
}
