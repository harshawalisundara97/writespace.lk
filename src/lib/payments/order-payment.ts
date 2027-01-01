import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendOrderConfirmation } from "@/lib/email/order";
import { recordOrderEmail } from "@/lib/email/order-log";
import { clearPurchasedCartItems } from "@/lib/cart/clear";

// Gateway-agnostic order transitions shared by the payment webhooks
// (Stripe, PayHere). Both are no-ops unless the order is still pending_payment.

type AdminDb = ReturnType<typeof createAdminClient>;

async function itemsForOrder(db: AdminDb, orderId: string) {
  const { data } = await db
    .from("order_items")
    .select("variant_id,quantity,product_name,line_total_minor")
    .eq("order_id", orderId);
  return data ?? [];
}

export async function markPaid(
  db: AdminDb, orderId: string, providerPaymentId: string, auditAfter: Record<string, unknown>,
) {
  const { data: order } = await db
    .from("orders")
    .select("id,status,order_number,email,total_minor,currency,cart_id")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.status !== "pending_payment") return; // already handled or gone

  const items = await itemsForOrder(db, orderId);

  // Decrement stock from the reservation.
  await db.rpc("commit_stock", {
    items: items.filter((i) => i.variant_id).map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
  });

  await db.from("orders").update({ status: "paid", reserved_until: null, placed_at: new Date().toISOString() }).eq("id", orderId);
  await db.from("payments").update({ status: "succeeded", provider_payment_id: providerPaymentId }).eq("order_id", orderId);
  await clearPurchasedCartItems(db, order.cart_id, items.map((i) => i.variant_id));

  await db.from("audit_logs").insert({
    action: "order.paid", entity: "orders", entity_id: orderId,
    after: { status: "paid", ...auditAfter },
  });

  const sent = await sendOrderConfirmation({
    to: order.email,
    orderNumber: order.order_number,
    totalMinor: order.total_minor,
    currency: order.currency,
    items: items.map((i) => ({ name: i.product_name, quantity: i.quantity, lineTotalMinor: i.line_total_minor })),
  });
  await recordOrderEmail(db, orderId, "confirmation", sent);
}

export async function markFailed(db: AdminDb, orderId: string) {
  const { data: order } = await db.from("orders").select("id,status").eq("id", orderId).maybeSingle();
  if (!order || order.status !== "pending_payment") return;
  const items = await itemsForOrder(db, orderId);
  await db.rpc("release_stock", {
    items: items.filter((i) => i.variant_id).map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
  });
  await db.from("orders").update({ status: "cancelled", reserved_until: null }).eq("id", orderId);
  await db.from("payments").update({ status: "failed" }).eq("order_id", orderId);
}
