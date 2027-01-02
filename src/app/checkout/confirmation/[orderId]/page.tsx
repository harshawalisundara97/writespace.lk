import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { canOfferGuestAccount } from "@/lib/auth/guest-account";
import { SaveDetails } from "@/components/checkout/save-details";
import { formatMoney } from "@/lib/pricing/money";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Order confirmation" };

export default async function ConfirmationPage({
  params, searchParams,
}: { params: Promise<{ orderId: string }>; searchParams: Promise<{ account?: string }> }) {
  const { orderId } = await params;
  const { account } = await searchParams;
  const db = createAdminClient();
  const { data: order } = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) notFound();

  const { data: items } = await db
    .from("order_items")
    .select("product_name,quantity,line_total_minor")
    .eq("order_id", orderId);

  // Only say "we've emailed you" when the email service accepted the message.
  const { data: sentLog } = await db.from("audit_logs").select("id")
    .eq("entity", "orders").eq("entity_id", orderId).eq("action", "order.email_sent").limit(1).maybeSingle();
  const emailNote = sentLog
    ? `We've emailed the details to ${order.email}.`
    : "Please keep your order number. You can use it on the Track order page.";

  const { data: { user } } = await (await createClient()).auth.getUser();
  const offerAccount = canOfferGuestAccount(order, Boolean(user));
  const accountCreated = account === "created" && Boolean(user) && order.customer_id === user?.id;

  const cod = order.payment_method === "cod";
  const paid = !cod && (order.status === "paid" || order.status === "fulfilled" || order.status === "shipped" || order.status === "delivered");
  const placed = paid || (cod && order.status !== "cancelled");

  return (
    <div className="ws-container max-w-xl py-16">
      <div className="rounded-2xl border border-line bg-paper-2 p-8 text-center">
        {placed ? <CheckCircle2 className="mx-auto h-14 w-14 text-mint" /> : <Clock className="mx-auto h-14 w-14 text-gold" />}
        <h1 className="mt-4 font-display text-2xl font-semibold">
          {placed ? "Order confirmed!" : "Payment processing…"}
        </h1>
        <p className="mt-2 text-ink-soft">
          {cod && placed
            ? `Thanks! Please have ${formatMoney(order.total_minor, order.currency)} in cash ready on ${order.delivery_method === "pickup" ? "collection" : "delivery"}. ${emailNote}`
            : paid
            ? `Thanks! ${emailNote}`
            : "We're confirming your payment. This page will show the final status once it clears."}
        </p>
        <p className="mt-4 text-sm text-ink-soft">Order number</p>
        <p className="font-display text-lg font-semibold">{order.order_number}</p>
      </div>

      <div className="mt-6 rounded-2xl border border-line p-6">
        <ul className="space-y-2 text-sm">
          {(items ?? []).map((i, idx) => (
            <li key={idx} className="flex justify-between">
              <span>{i.quantity}× {i.product_name}</span>
              <span>{formatMoney(i.line_total_minor, order.currency)}</span>
            </li>
          ))}
        </ul>
        {cod && order.cod_fee_minor > 0 && (
          <div className="mt-2 flex justify-between text-sm text-ink-soft">
            <span>Cash on delivery fee</span><span>{formatMoney(order.cod_fee_minor, order.currency)}</span>
          </div>
        )}
        {(order.loyalty_discount_minor ?? 0) > 0 && (
          <div className="mt-2 flex justify-between text-sm text-ink-soft">
            <span>Loyalty points ({order.loyalty_points_redeemed})</span><span>− {formatMoney(order.loyalty_discount_minor, order.currency)}</span>
          </div>
        )}
        {order.gift_wrap && (
          <div className="mt-2 flex justify-between text-sm text-ink-soft">
            <span>Gift wrap</span><span>{order.gift_wrap_minor > 0 ? formatMoney(order.gift_wrap_minor, order.currency) : "Free"}</span>
          </div>
        )}
        <div className="mt-4 flex justify-between border-t border-line pt-4 font-semibold">
          <span>Total</span><span>{formatMoney(order.total_minor, order.currency)}</span>
        </div>
      </div>

      {accountCreated && (
        <p className="mt-6 rounded-xl bg-mint/15 px-4 py-3 text-sm text-mint" role="status">
          Account created — this order is saved to your account.
        </p>
      )}
      {offerAccount && <SaveDetails orderId={order.id} email={order.email} />}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/products"><Button variant="outline">Continue shopping</Button></Link>
        <Link href="/account/orders"><Button>View my orders</Button></Link>
      </div>
    </div>
  );
}
