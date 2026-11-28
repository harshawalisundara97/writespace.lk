export interface ReviewView {
  id: string;
  rating: number;      // 1-5
  title: string | null;
  body: string | null;
  author: string;
  created_at: string;
  verified: boolean;
  helpful: number;                 // helpful votes
  photos: { url: string }[];       // signed URLs (approved reviews only), max 3
  votedByMe?: boolean;             // viewer already marked it helpful
  mine?: boolean;                  // viewer wrote it (can't vote on it)
}

export type ReviewSort = "helpful" | "recent";

/** Most helpful first (ties: newest), or newest first. Returns a new array. */
export function sortReviews(items: ReviewView[], sort: ReviewSort): ReviewView[] {
  const byDate = (a: ReviewView, b: ReviewView) => b.created_at.localeCompare(a.created_at);
  return [...items].sort(sort === "helpful" ? (a, b) => (b.helpful - a.helpful) || byDate(a, b) : byDate);
}

export interface ReviewSummary {
  average: number;           // 0 when no reviews
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function summarize(items: ReviewView[]): ReviewSummary {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<1 | 2 | 3 | 4 | 5, number>;
  for (const r of items) distribution[Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5]++;
  const count = items.length;
  const average = count ? items.reduce((s, r) => s + r.rating, 0) / count : 0;
  return { average, count, distribution };
}
