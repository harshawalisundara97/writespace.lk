// Guest cart -> account cart on sign-in (CUST-05). Pure: decides the quantity per variant in
// the account's cart after the guest cart is folded in. A variant in both keeps the larger
// quantity (the shopper re-added the same thing, not "wants double").
export interface CartQty { variant_id: string; quantity: number }

export function planCartMerge(accountItems: CartQty[], guestItems: CartQty[]): CartQty[] {
  const have = new Map(accountItems.map((i) => [i.variant_id, i.quantity]));
  const out: CartQty[] = [];
  for (const g of guestItems) {
    if (!(g.quantity > 0)) continue;
    const current = have.get(g.variant_id) ?? 0;
    if (g.quantity > current) out.push({ variant_id: g.variant_id, quantity: g.quantity });
  }
  return out;
}
