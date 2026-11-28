// CUST-03 — "Frequently bought together": pure helpers shared by the query, demo mode and tests.
import type { ProductWithVariants } from "@/lib/types";

/** Owner decision 2026-11-25: a pair needs ≥ 3 distinct paid/delivered orders. */
export const FBT_MIN_COUNT = 3;
/** Companions shown next to the current product. */
export const FBT_MAX = 3;
export const FBT_PAID_STATUSES = ["paid", "fulfilled", "shipped", "delivered"] as const;

export interface Basket { status: string; productIds: string[] }
export interface CoPurchase { productId: string; count: number }

/** Co-purchase counts for `productId` (mirrors SQL `frequently_bought_together`). */
export function coPurchaseCounts(baskets: Basket[], productId: string, minCount = FBT_MIN_COUNT): CoPurchase[] {
  const counts = new Map<string, number>();
  for (const b of baskets) {
    if (!(FBT_PAID_STATUSES as readonly string[]).includes(b.status)) continue;
    const ids = new Set(b.productIds);
    if (!ids.has(productId)) continue;
    for (const id of ids) if (id !== productId) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, n]) => n >= Math.max(minCount, 1))
    .map(([id, n]) => ({ productId: id, count: n }))
    .sort((a, b) => b.count - a.count || a.productId.localeCompare(b.productId));
}

type Variant = ProductWithVariants["product_variants"][number];

const available = (v: Variant) => (v.inventory?.on_hand ?? 0) - (v.inventory?.reserved ?? 0);

/** First active variant with stock (by position), or null when the product is sold out. */
export function defaultVariant(p: ProductWithVariants): Variant | null {
  return [...(p.product_variants ?? [])]
    .sort((a, b) => a.position - b.position)
    .find((v) => v.is_active && available(v) > 0) ?? null;
}

export type FbtSource = "together" | "related";

/**
 * Co-purchased products (in rank order) when any are in stock, else related products.
 * Out-of-stock items are hidden (owner decision 2026-11-25); never repeats the current product.
 */
export function pickCompanions(
  currentId: string,
  ranked: ProductWithVariants[],
  related: ProductWithVariants[],
  max = FBT_MAX,
): { source: FbtSource; products: ProductWithVariants[] } {
  const usable = (list: ProductWithVariants[]) => {
    const seen = new Set<string>([currentId]);
    return list.filter((p) => {
      if (seen.has(p.id) || !defaultVariant(p)) return false;
      seen.add(p.id);
      return true;
    }).slice(0, max);
  };
  const together = usable(ranked);
  if (together.length) return { source: "together", products: together };
  return { source: "related", products: usable(related) };
}
