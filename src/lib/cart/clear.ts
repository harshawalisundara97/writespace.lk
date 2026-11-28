import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type AdminDb = ReturnType<typeof createAdminClient>;

/**
 * Remove the purchased lines from the cart an order was placed from (AUD-04).
 * Only those variants go, so anything added to the cart after checkout stays.
 * Best effort: a failure here must not undo a placed/paid order.
 */
export async function clearPurchasedCartItems(db: AdminDb, cartId: string | null | undefined, variantIds: (string | null)[]) {
  const ids = variantIds.filter((v): v is string => !!v);
  if (!cartId || ids.length === 0) return;
  const { error } = await db.from("cart_items").delete().eq("cart_id", cartId).in("variant_id", ids);
  if (error) console.error("clearPurchasedCartItems", cartId, error.message);
}
