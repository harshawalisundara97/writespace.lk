import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { markPaid, markFailed } from "@/lib/payments/order-payment";
import {
  PAYHERE_STATUS, formatPayhereAmount, parsePayhereNotify, verifyPayhereNotify,
} from "@/lib/payments/payhere-checkout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// PayHere notify_url (TASK-NEXT-001b): server-to-server, form-encoded. Verifies
// md5sig, de-dupes, checks amount/currency against the order, then marks the
// order paid (recording PayHere's payment_id for refunds) or failed.
export async function POST(req: NextRequest) {
  const merchantId = process.env.PAYHERE_MERCHANT_ID;
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
  if (!merchantId || !merchantSecret) {
    return NextResponse.json({ error: "PayHere not configured" }, { status: 503 });
  }

  const n = parsePayhereNotify(new URLSearchParams(await req.text()));
  if (!n) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  if (!verifyPayhereNotify(n, merchantId, merchantSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const db = createAdminClient();

  // Idempotency: one row per (payment, status) — a later status change still processes.
  const eventId = `payhere:${n.paymentId}:${n.statusCode}`;
  const { error: dupeErr } = await db.from("webhook_events").insert({ id: eventId, provider: "payhere" });
  if (dupeErr) return NextResponse.json({ received: true, duplicate: true });

  try {
    const { data: order } = await db
      .from("orders").select("id,total_minor,currency").eq("id", n.orderId).maybeSingle();
    if (!order) return NextResponse.json({ received: true, unknownOrder: true });

    if (n.statusCode === PAYHERE_STATUS.success) {
      if (n.amount !== formatPayhereAmount(order.total_minor) || n.currency !== order.currency) {
        // Signed but doesn't match what we charged: don't fulfil; leave for an admin.
        console.error("[payhere] amount mismatch", { orderId: order.id, amount: n.amount, currency: n.currency });
        await db.from("audit_logs").insert({
          action: "payment.amount_mismatch", entity: "orders", entity_id: order.id,
          after: { provider: "payhere", payment_id: n.paymentId, amount: n.amount, currency: n.currency },
        });
        return NextResponse.json({ received: true, mismatch: true });
      }
      await markPaid(db, order.id, n.paymentId, { provider: "payhere", payment_id: n.paymentId, method: n.method });
    } else if (n.statusCode === PAYHERE_STATUS.canceled || n.statusCode === PAYHERE_STATUS.failed) {
      await markFailed(db, order.id);
    } else if (n.statusCode === PAYHERE_STATUS.chargedback) {
      await db.from("audit_logs").insert({
        action: "payment.chargeback", entity: "orders", entity_id: order.id,
        after: { provider: "payhere", payment_id: n.paymentId, status_message: n.statusMessage },
      });
    }
    // PAYHERE_STATUS.pending: nothing to do; a final status follows.
  } catch (e) {
    console.error("[payhere] handler error", e);
    // Let PayHere's retry reprocess this notice.
    await db.from("webhook_events").delete().eq("id", eventId);
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
