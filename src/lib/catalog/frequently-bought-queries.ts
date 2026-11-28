import "server-only";
import { unstable_cache } from "next/cache";
import { hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { demoOrderBaskets } from "@/lib/demo/data";
import { getProductsByIds, getRelatedProducts } from "@/lib/catalog/queries";
import {
  FBT_MAX, FBT_MIN_COUNT, coPurchaseCounts, pickCompanions, type FbtSource,
} from "@/lib/catalog/frequently-bought";
import type { ProductWithVariants } from "@/lib/types";

// Ranked co-purchase ids change slowly (only when orders are paid), so they are cached for an
// hour per product. Stock/price come from the live product fetch, so sold-out items still drop
// out within the PDP's 60 s revalidate. No cookies here (required inside unstable_cache); the
// RPC is security definer and returns aggregates only.
const cachedCoPurchaseIds = unstable_cache(
  async (productId: string): Promise<string[]> => {
    const { data, error } = await createAdminClient().rpc("frequently_bought_together", {
      pid: productId, min_count: FBT_MIN_COUNT, lim: FBT_MAX * 3,
    });
    if (error) return [];
    return ((data ?? []) as { product_id: string }[]).map((r) => r.product_id);
  },
  ["fbt-co-purchase-ids"],
  { revalidate: 3600, tags: ["fbt"] },
);

async function coPurchaseIds(productId: string): Promise<string[]> {
  if (!hasSupabase()) return coPurchaseCounts(demoOrderBaskets, productId).map((c) => c.productId);
  return cachedCoPurchaseIds(productId);
}

/** Companions for the PDP block: co-purchases (≥ 3 orders, in stock) or related products. */
export async function getFrequentlyBoughtTogether(
  product: Pick<ProductWithVariants, "id" | "category_id">,
): Promise<{ source: FbtSource; products: ProductWithVariants[] }> {
  const ids = await coPurchaseIds(product.id);
  const [fetched, related] = await Promise.all([
    getProductsByIds(ids),
    getRelatedProducts(product.category_id, product.id, FBT_MAX + 3),
  ]);
  const byId = new Map(fetched.map((p) => [p.id, p]));
  const ranked = ids.flatMap((id) => byId.get(id) ?? []);
  return pickCompanions(product.id, ranked, related);
}
