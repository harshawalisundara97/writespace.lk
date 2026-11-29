// Maps a catalogue product to the lean, serialisable shape the /play client
// stage needs (WS-001). Keeping this server-side avoids shipping the full
// ProductWithVariants graph to the browser.
import type { ProductWithVariants } from "@/lib/types";
import { demoImage } from "@/lib/catalog/demo-image";

export interface StageProduct {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  imageUrl: string;
  variantId: string;
  variantName: string | null;
  priceMinor: number;
  compareAtMinor: number | null;
  currency: string;
  /** on_hand − reserved for the primary variant; null when unknown. */
  available: number | null;
}

function variantAvailable(v: { inventory?: { on_hand?: number; reserved?: number } | null }): number | null {
  const inv = v.inventory;
  if (!inv || inv.on_hand == null) return null;
  return Math.max(0, (inv.on_hand ?? 0) - (inv.reserved ?? 0));
}

/**
 * Pick the cheapest active, in-stock variant and return a StageProduct, or null
 * when the product has no usable variant (so it never appears un-addable).
 */
export function toStageProduct(p: ProductWithVariants): StageProduct | null {
  const variants = (p.product_variants ?? []).filter((v) => v.is_active);
  if (variants.length === 0) return null;
  // Prefer the cheapest variant that still has stock; fall back to the cheapest.
  const sorted = [...variants].sort((a, b) => a.price_minor - b.price_minor);
  const primary = sorted.find((v) => (variantAvailable(v) ?? 1) > 0) ?? sorted[0];
  const available = variantAvailable(primary);
  const img = p.images?.[0]?.url ?? demoImage(p.id);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    imageUrl: img,
    variantId: primary.id,
    variantName: primary.name,
    priceMinor: primary.price_minor,
    compareAtMinor: primary.compare_at_minor,
    currency: primary.currency ?? "LKR",
    available,
  };
}

/** Map a product list to stage products, dropping any that aren't addable. */
export function toStageProducts(products: ProductWithVariants[], limit = 8): StageProduct[] {
  const out: StageProduct[] = [];
  const seen = new Set<string>();
  for (const p of products) {
    if (seen.has(p.id)) continue;
    const sp = toStageProduct(p);
    if (!sp) continue;
    seen.add(p.id);
    out.push(sp);
    if (out.length >= limit) break;
  }
  return out;
}
