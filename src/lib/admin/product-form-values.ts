import { parseCount, parsePrice } from "@/lib/admin/number-input";
import type { VariantInput } from "@/lib/validation/product";

export type VariantRow = {
  id?: string; sku: string; name: string; price: string; compareAt: string;
  onHand: string;
  /** Stock when the form opened; only the difference is saved, so sales made meanwhile are kept. */
  loadedOnHand: number;
  lowStock: string; is_active: boolean;
};

export function variantPayload(v: VariantRow): { ok: true; value: VariantInput } | { ok: false; error: string } {
  const fail = (field: string, error: string) => ({ ok: false as const, error: `${v.sku || "New variant"}, ${field}: ${error}` });
  const price = parsePrice(v.price);
  if (!price.ok) return fail("price", price.error);
  const compareAt = v.compareAt.trim() ? parsePrice(v.compareAt) : null;
  if (compareAt && !compareAt.ok) return fail("compare-at price", compareAt.error);
  const onHand = parseCount(v.onHand);
  if (!onHand.ok) return fail("stock", onHand.error);
  const lowStock = parseCount(v.lowStock);
  if (!lowStock.ok) return fail("low-stock level", lowStock.error);
  return {
    ok: true,
    value: {
      id: v.id, sku: v.sku, name: v.name,
      price_minor: price.value, compare_at_minor: compareAt?.value ?? null,
      stock_change: onHand.value - v.loadedOnHand,
      low_stock_threshold: lowStock.value, is_active: v.is_active,
    },
  };
}
