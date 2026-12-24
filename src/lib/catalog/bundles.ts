import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import type { BundleWithItems, BundleItem, ProductVariant } from "@/lib/types";
import { demoBundles, demoBundleBySlug } from "@/lib/demo/data";
import { normalizeTiers, tierUnitPrice } from "@/lib/catalog/pricing-tiers";

// Nested select: bundle + its items joined to the full product (+ variants +
// inventory) and the specific chosen variant.
export const BUNDLE_SELECT =
  "id,name,slug,description,age_group,grade_label,image_url,bundle_price_minor,is_featured,position,status,created_at," +
  "bundle_items(quantity,position," +
  "product:products(id,category_id,name,slug,description,brand,age_group,status,images,seo_title,seo_description,specs,price_tiers,created_at," +
  "product_variants(id,product_id,sku,name,options,price_minor,compare_at_minor,currency,position,is_active," +
  "inventory(variant_id,on_hand,reserved,low_stock_threshold)))," +
  "variant:product_variants(id,product_id,sku,name,options,price_minor,compare_at_minor,currency,position,is_active))";

export type RawBundleRow = Omit<BundleWithItems, "items"> & {
  bundle_items: { quantity: number; position: number; product: unknown; variant: unknown }[];
};

export function shapeBundle(row: RawBundleRow): BundleWithItems {
  const items = (row.bundle_items ?? [])
    .filter((bi) => bi.product)
    .sort((a, b) => a.position - b.position)
    .map((bi): BundleItem => ({
      quantity: bi.quantity,
      product: bi.product as BundleItem["product"],
      variant: (bi.variant as ProductVariant | null) ?? null,
    }));
  const { bundle_items: _omit, ...bundle } = row;
  void _omit;
  return { ...bundle, items };
}

export async function getBundles(): Promise<BundleWithItems[]> {
  if (!hasSupabase()) return demoBundles();
  const supabase = await createClient();
  const { data } = await supabase
    .from("bundles").select(BUNDLE_SELECT).eq("status", "published").order("position");
  return ((data ?? []) as unknown as RawBundleRow[]).map(shapeBundle);
}

export async function getBundleBySlug(slug: string): Promise<BundleWithItems | null> {
  if (!hasSupabase()) return demoBundleBySlug(slug);
  const supabase = await createClient();
  const { data } = await supabase
    .from("bundles").select(BUNDLE_SELECT).eq("slug", slug).eq("status", "published").maybeSingle();
  return data ? shapeBundle(data as unknown as RawBundleRow) : null;
}

export async function getBundleSlugs(): Promise<string[]> {
  if (!hasSupabase()) return demoBundles().map((b) => b.slug);
  const supabase = await createClient();
  const { data } = await supabase.from("bundles").select("slug").eq("status", "published");
  return ((data ?? []) as { slug: string }[]).map((r) => r.slug);
}

// ---- pricing ----

/** The variant a bundle item resolves to (explicit, else the product's first). */
export function itemVariant(item: BundleItem): ProductVariant | null {
  return item.variant ?? item.product.product_variants?.[0] ?? null;
}

/** Unit price of a pack item, exactly as the cart charges it (quantity discount included). */
export function bundleItemUnitMinor(item: BundleItem): number {
  return tierUnitPrice(itemVariant(item)?.price_minor ?? 0, item.quantity, normalizeTiers(item.product.price_tiers));
}

export interface BundlePricing {
  totalMinor: number;
  currency: string;
}

/**
 * What the shopper pays for a pack: the total of its items, because the cart charges them
 * one by one. `bundle_price_minor` is not shown until it is really charged (WS-003).
 */
export function bundlePricing(bundle: BundleWithItems): BundlePricing {
  let totalMinor = 0;
  let currency = "LKR";
  for (const item of bundle.items) {
    const v = itemVariant(item);
    if (!v) continue;
    totalMinor += bundleItemUnitMinor(item) * item.quantity;
    currency = v.currency ?? currency;
  }
  return { totalMinor, currency };
}
