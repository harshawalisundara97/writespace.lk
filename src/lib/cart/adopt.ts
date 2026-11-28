import "server-only";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { planCartMerge } from "@/lib/cart/merge";

const CART_COOKIE = "ws_cart"; // same cookie as src/lib/cart/actions.ts

// After sign-in, carry the signed-out (cookie) cart into the account so checkout continues
// with what the shopper just added. No account cart yet: the guest cart becomes it. Otherwise
// its items are folded in (planCartMerge) and the guest cart is deleted. Stock is reserved on
// orders, not carts, so moving lines is safe. Best effort — callers must not block on it.
// Not a server action: takes a user id, so only call it with the verified signed-in user.
export async function adoptGuestCart(userId: string): Promise<void> {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) return;
  const db = createAdminClient();

  const { data: guest } = await db.from("carts").select("id").eq("anon_token", token).is("customer_id", null).limit(1).maybeSingle();
  if (guest) {
    const { data: mine } = await db.from("carts").select("id").eq("customer_id", userId).limit(1).maybeSingle();
    if (!mine) {
      await db.from("carts").update({ customer_id: userId, anon_token: null }).eq("id", guest.id);
    } else {
      const [{ data: accountItems }, { data: guestItems }] = await Promise.all([
        db.from("cart_items").select("variant_id,quantity").eq("cart_id", mine.id),
        db.from("cart_items").select("variant_id,quantity").eq("cart_id", guest.id),
      ]);
      const upserts = planCartMerge(accountItems ?? [], guestItems ?? []);
      if (upserts.length) {
        const { error } = await db.from("cart_items")
          .upsert(upserts.map((u) => ({ cart_id: mine.id, ...u })), { onConflict: "cart_id,variant_id" });
        if (error) { console.error("[cart] adopt merge failed", error.message); return; }
      }
      await db.from("carts").delete().eq("id", guest.id);
    }
  }
  jar.delete(CART_COOKIE);
}
