"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { CartLine } from "@/lib/types";
import { BLOCKED_MESSAGE, isCustomerBlocked } from "@/lib/auth/blocked";
import { getCartId, getCartLines, getPromoCode } from "@/lib/cart/actions";
import { TOO_MANY, withinLimit } from "@/lib/security/rate-limit";
import { verifyFormToken } from "@/lib/security/form-token";
import { getActivePromotions, getStoreSettings } from "@/lib/catalog/queries";
import { computeTotals } from "@/lib/pricing/cart-total";
import { getPaymentProvider } from "@/lib/payments";
import { isOnlinePaymentReady } from "@/lib/payments/online";
import { recordOrderEmail } from "@/lib/email/order-log";
import { orderNumber } from "@/lib/orders/number";
import { checkoutSchema } from "@/lib/validation/checkout";
import { codEligibility, paymentFee, toCodSettings } from "@/lib/checkout/cod";
import { resolveGift, toGiftSettings } from "@/lib/checkout/gift";
import { resolveRedemption, toLoyaltySettings } from "@/lib/loyalty/rules";
import { customerBalance, debitRedeemedPoints } from "@/lib/loyalty/service";
import { deliveryMethod, isDeliveryMethodEnabled, toDeliverySettings } from "@/lib/checkout/delivery";

const HOLD_MINUTES = 15;
const RELOAD = "This checkout page is out of date. Please reload it and try again.";


export interface CheckoutResult {
  ok: boolean;
  error?: string;
  orderId?: string;
  clientSecret?: string;
  redirectUrl?: string;
  redirectFields?: Record<string, string>;
  provider?: string;
}

export async function createCheckout(raw: unknown): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid address" };
  }
  const { delivery_method, payment_method, district, gift_wrap, gift_message, loyalty_points, form_token, website, ...contact } = parsed.data;
  if (payment_method === "online" && !isOnlinePaymentReady()) {
    return { ok: false, error: "Online payment is not available. Please choose cash on delivery." };
  }
  if (website) return { ok: false, error: RELOAD };
  if (!(await withinLimit("checkout"))) return { ok: false, error: TOO_MANY };
  const cartId = await getCartId();
  const page = cartId ? verifyFormToken(form_token, cartId) : null;
  if (!cartId || !page?.ok) return { ok: false, error: RELOAD };
  // Store pickup carries no delivery address — keep contact details only.
  const address = deliveryMethod(delivery_method).needsAddress
    ? { ...contact, district: district || "" }
    : { ...contact, district: "", line1: "", line2: "", city: "", postal_code: "" };

  const db = createAdminClient();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id ?? null;
  if (userId && await isCustomerBlocked(userId)) return { ok: false, error: BLOCKED_MESSAGE };

  // Recompute everything server-side — never trust client prices.
  const [lines, code, promotions, settings, { data: already }] = await Promise.all([
    getCartLines(), getPromoCode(), getActivePromotions(), getStoreSettings(),
    db.from("orders").select("id").eq("idempotency_key", page.key).eq("payment_method", "cod").maybeSingle(),
  ]);
  if (already) {
    // Same page sent again after its order went through (e.g. the reply was lost): show that order.
    // With new things in the cart it is a stale page, and must not look like a new order.
    return lines.length === 0 ? { ok: true, orderId: already.id, provider: "cod" } : { ok: false, error: RELOAD };
  }
  if (lines.length === 0) return { ok: false, error: "Your cart is empty" };
  if (!isDeliveryMethodEnabled(delivery_method, toDeliverySettings(settings))) {
    return { ok: false, error: `${deliveryMethod(delivery_method).label} is not available right now` };
  }

  // Stock sanity before reserving.
  for (const l of lines) {
    if (l.quantity > l.available) return { ok: false, error: `Not enough stock for ${l.product_name}` };
  }

  const totals = computeTotals(
    lines, promotions,
    {
      flat_shipping_minor: settings.flat_shipping_minor,
      free_shipping_threshold_minor: settings.free_shipping_threshold_minor,
      tax_rate_bps: settings.tax_rate_bps,
      express_surcharge_minor: settings.express_surcharge_minor,
      delivery_method,
    },
    code,
  );

  // Cash on delivery: re-check admin rules server-side and add the fee.
  const cod = payment_method === "cod";
  const codSettings = toCodSettings(settings);
  if (cod) {
    const check = codEligibility(codSettings, { orderTotalMinor: totals.total_minor, deliveryMethod: delivery_method, district });
    if (!check.ok) return { ok: false, error: check.reason };
  }
  const codFee = paymentFee(payment_method, codSettings);
  const gift = resolveGift(toGiftSettings(settings), { gift_wrap, gift_message });
  if (!gift.ok) return { ok: false, error: gift.reason };
  // Loyalty points (signed-in only): capped on merchandise after promo discounts.
  if (loyalty_points > 0 && !userId) return { ok: false, error: "Sign in to use loyalty points" };
  const redeem = resolveRedemption(toLoyaltySettings(settings), {
    points: loyalty_points,
    balance: loyalty_points > 0 && userId ? await customerBalance(db, userId) : 0,
    subtotalMinor: totals.subtotal_minor - totals.discount_minor,
  });
  if (!redeem.ok) return { ok: false, error: redeem.reason };
  const totalMinor = totals.total_minor - redeem.discount_minor + codFee + gift.fee_minor;

  if (cod) {
    return placeCodOrder(db, {
      key: page.key, cartId, lines,
      order: {
        customer_id: userId, email: address.email, currency: settings.currency,
        subtotal_minor: totals.subtotal_minor, discount_minor: totals.discount_minor, shipping_minor: totals.shipping_minor,
        tax_minor: totals.tax_minor, total_minor: totalMinor, cod_fee_minor: codFee,
        gift_wrap: gift.gift_wrap, gift_wrap_minor: gift.fee_minor, gift_message: gift.gift_message,
        loyalty_points_redeemed: redeem.points, loyalty_discount_minor: redeem.discount_minor,
        shipping_address: address, delivery_method,
      },
    });
  }

  // ---- Online payment (off until a gateway is set up) ----
  const items = lines.map((l) => ({ variant_id: l.variant_id, quantity: l.quantity }));

  // Reserve stock atomically (throws P0001 if short).
  const { error: reserveErr } = await db.rpc("reserve_stock", { items, hold_minutes: HOLD_MINUTES });
  if (reserveErr) return { ok: false, error: "Some items just went out of stock. Please review your cart." };

  const idempotencyKey = crypto.randomUUID();
  const reservedUntil = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();

  // Create order.
  const { data: order, error: orderErr } = await db
    .from("orders")
    .insert({
      order_number: orderNumber(),
      customer_id: userId,
      email: address.email,
      status: "pending_payment",
      currency: settings.currency,
      subtotal_minor: totals.subtotal_minor,
      discount_minor: totals.discount_minor,
      shipping_minor: totals.shipping_minor,
      tax_minor: totals.tax_minor,
      total_minor: totalMinor,
      payment_method,
      cod_fee_minor: codFee,
      gift_wrap: gift.gift_wrap,
      gift_wrap_minor: gift.fee_minor,
      gift_message: gift.gift_message,
      loyalty_points_redeemed: redeem.points,
      loyalty_discount_minor: redeem.discount_minor,
      shipping_address: address,
      delivery_method,
      idempotency_key: idempotencyKey,
      reserved_until: reservedUntil,
      cart_id: cartId,
    })
    .select("id, order_number")
    .single();

  if (orderErr || !order) {
    await db.rpc("release_stock", { items });
    return { ok: false, error: "Could not create order. Please try again." };
  }

  // Debit points now; the cancel trigger (0021) credits them back if the order dies.
  if (redeem.points > 0 && userId) {
    const debited = await debitRedeemedPoints(db, { customerId: userId, orderId: order.id, points: redeem.points, discountMinor: redeem.discount_minor });
    if (!debited) {
      await db.rpc("release_stock", { items });
      await db.from("orders").update({ status: "cancelled", reserved_until: null, loyalty_points_redeemed: 0 }).eq("id", order.id);
      return { ok: false, error: "Could not apply your points. Please try again." };
    }
  }

  // Undo a half-created order: free the hold and cancel it (the 0021 cancel
  // trigger credits back any redeemed points).
  const abort = async (error: string): Promise<CheckoutResult> => {
    await db.rpc("release_stock", { items });
    await db.from("orders").update({ status: "cancelled", reserved_until: null }).eq("id", order.id);
    return { ok: false, error };
  };

  // Snapshot line items.
  const { error: itemsErr } = await db.from("order_items").insert(
    lines.map((l) => ({
      order_id: order.id,
      variant_id: l.variant_id,
      product_name: l.product_name,
      sku: l.sku,
      unit_price_minor: l.unit_price_minor,
      quantity: l.quantity,
      line_total_minor: l.unit_price_minor * l.quantity,
    })),
  );
  if (itemsErr) return abort("Could not create order. Please try again.");

  // Payment row + provider intent.
  const { data: payment, error: paymentErr } = await db
    .from("payments")
    .insert({
      order_id: order.id,
      provider: getPaymentProvider().name,
      status: "requires_payment",
      amount_minor: totalMinor,
      currency: settings.currency,
    })
    .select("id")
    .single();
  if (paymentErr || !payment) return abort("Could not start payment. Please try again.");

  try {
    const intent = await getPaymentProvider().createIntent({
      orderId: order.id,
      amountMinor: totalMinor,
      currency: settings.currency,
      email: address.email,
      idempotencyKey,
      orderNumber: order.order_number,
      customer: {
        fullName: address.full_name,
        phone: address.phone,
        address: [address.line1, address.line2].filter(Boolean).join(", "),
        city: address.city ?? "",
        country: "Sri Lanka",
      },
    });
    await db.from("payments").update({ provider_payment_id: intent.providerPaymentId }).eq("id", payment.id);
    return {
      ok: true,
      orderId: order.id,
      clientSecret: intent.clientSecret,
      redirectUrl: intent.redirectUrl,
      redirectFields: intent.redirectFields,
      provider: intent.provider,
    };
  } catch (e) {
    // Roll back the hold so stock isn't stranded if the gateway call fails.
    return abort(e instanceof Error ? e.message : "Payment setup failed");
  }
}

type AdminDb = ReturnType<typeof createAdminClient>;

const REFUSALS: Record<string, string> = {
  OUT_OF_STOCK: "Some items just went out of stock. Please review your cart.",
  CART_CHANGED: "Your cart has changed, or this order was already placed. Please check your cart and try again.",
  NOT_FOR_SALE: "Something in your cart is no longer for sale. Please remove it and try again.",
  TOO_MANY_ORDERS: "We've had several orders with this phone number or email today. Please contact us to place another.",
  NOT_ENOUGH_POINTS: "Could not apply your points. Please try again.",
};

/**
 * Cash on delivery, in one database transaction (0036): order, items, stock, payment, points and cart
 * all change or none do, and the same page or cart can't order twice. The order stays pending_payment
 * (awaiting payment) until it is marked delivered.
 */
async function placeCodOrder(
  db: AdminDb, o: { key: string; cartId: string; lines: CartLine[]; order: Record<string, unknown> & { email: string; total_minor: number; currency: string } },
): Promise<CheckoutResult> {
  const { data, error } = await db.rpc("place_cod_order", {
    p_key: o.key, p_cart: o.cartId, p_order: o.order,
    p_lines: o.lines.map((l) => ({
      variant_id: l.variant_id, quantity: l.quantity, unit_price_minor: l.unit_price_minor, product_name: l.product_name, sku: l.sku,
    })),
  });
  const placed = data as { id: string; order_number: string; duplicate: boolean } | null;
  if (error || !placed?.id) {
    const known = Object.keys(REFUSALS).find((c) => error?.message === c);
    if (!known) console.error("[checkout] place_cod_order failed", error?.message);
    return { ok: false, error: known ? REFUSALS[known] : "Could not place your order. Please try again." };
  }
  if (!placed.duplicate) {
    const { sendOrderConfirmation } = await import("@/lib/email/order");
    const sent = await sendOrderConfirmation({
      to: o.order.email, orderNumber: placed.order_number, totalMinor: o.order.total_minor, currency: o.order.currency,
      items: o.lines.map((l) => ({ name: l.product_name, quantity: l.quantity, lineTotalMinor: l.unit_price_minor * l.quantity })),
    }).catch(() => false);
    await recordOrderEmail(db, placed.id, "confirmation", sent);
  }
  return { ok: true, orderId: placed.id, provider: "cod" };
}
