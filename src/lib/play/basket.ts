// Pure, immutable basket model for the /play experience (WS-001).
//
// This is the VISUAL basket shown on the /play stage. It is display-only:
// prices are shown from the variant the stage already loaded, exactly as the
// product cards do, and the server re-computes trusted totals at checkout.
// When the real cart is enabled the /play UI mirrors every change into the
// existing cart actions; this model just drives the on-screen basket.
//
// Money stays in integer minor units (LKR cents) — never floats (project rule).

import type { CartLine } from "@/lib/types";

export interface BasketItem {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string | null;
  unitPriceMinor: number;
  currency: string;
  imageUrl: string | null;
  quantity: number;
  /** Max addable (on_hand − reserved); null = unknown/unbounded. */
  available: number | null;
}

/** Keyed by variantId; insertion order is preserved for stable rendering. */
export type Basket = Record<string, BasketItem>;

type NewItem = Omit<BasketItem, "quantity">;

function clampQty(qty: number, available: number | null): number {
  const q = Math.max(0, Math.floor(qty));
  if (available == null) return q;
  return Math.min(q, Math.max(0, Math.floor(available)));
}

/** Add `qty` of an item, merging with any existing line. Returns a new basket. */
export function addItem(basket: Basket, item: NewItem, qty = 1): Basket {
  const existing = basket[item.variantId];
  const nextQty = clampQty((existing?.quantity ?? 0) + qty, item.available);
  if (nextQty <= 0) return basket;
  return { ...basket, [item.variantId]: { ...item, quantity: nextQty } };
}

/** Set an exact quantity. qty ≤ 0 removes the line. Returns a new basket. */
export function setQuantity(basket: Basket, variantId: string, qty: number): Basket {
  const existing = basket[variantId];
  if (!existing) return basket;
  const nextQty = clampQty(qty, existing.available);
  if (nextQty <= 0) return removeItem(basket, variantId);
  if (nextQty === existing.quantity) return basket;
  return { ...basket, [variantId]: { ...existing, quantity: nextQty } };
}

/** Remove a line entirely. Returns a new basket. */
export function removeItem(basket: Basket, variantId: string): Basket {
  if (!(variantId in basket)) return basket;
  const next = { ...basket };
  delete next[variantId];
  return next;
}

/**
 * The basket as the real cart has it. Lines already on screen keep their place,
 * so a refresh never reshuffles the bag.
 */
export function fromCart(lines: CartLine[], onScreen: Basket = {}): Basket {
  const cart = new Map(lines.filter((l) => l.quantity > 0).map((l) => [l.variant_id, l]));
  const ids = [...Object.keys(onScreen).filter((id) => cart.has(id)), ...[...cart.keys()].filter((id) => !(id in onScreen))];
  return Object.fromEntries(ids.map((id) => {
    const l = cart.get(id)!;
    return [id, {
      variantId: id, productId: l.product_id, slug: l.product_slug, name: l.product_name,
      variantName: l.variant_name, unitPriceMinor: l.unit_price_minor,
      currency: onScreen[id]?.currency ?? "LKR", imageUrl: l.image?.url ?? null,
      quantity: l.quantity, available: l.available,
    }];
  }));
}

/** Lines in insertion order. */
export function basketLines(basket: Basket): BasketItem[] {
  return Object.values(basket);
}

/** Total item count across all lines. */
export function basketCount(basket: Basket): number {
  return basketLines(basket).reduce((n, l) => n + l.quantity, 0);
}

/** Subtotal in minor units (display-only). */
export function basketSubtotalMinor(basket: Basket): number {
  return basketLines(basket).reduce((sum, l) => sum + l.unitPriceMinor * l.quantity, 0);
}

export function isEmpty(basket: Basket): boolean {
  return basketCount(basket) === 0;
}
