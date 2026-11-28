import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { renderBackInStock, sendEmail } from "@/lib/email/marketing";
import { availableUnits } from "@/lib/stock-alerts/rules";
import { allowedAlerts } from "@/lib/account/notification-prefs";
import { unsubscribeSecret, unsubscribeToken } from "@/lib/cart/abandoned";

type AdminDb = ReturnType<typeof createAdminClient>;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/**
 * Email everyone waiting on these variants that are now sellable, then mark
 * their alerts notified. Called after stock is added (admin adjust, CSV import).
 * Never throws — a failed notification must not fail the stock change.
 * Skips accounts that switched back-in-stock emails off (CUST-08); their alerts
 * stay pending, so turning the emails back on resumes them.
 */
export async function notifyBackInStock(db: AdminDb, variantIds: string[], actor: string | null = null): Promise<number> {
  if (variantIds.length === 0) return 0;
  try {
    const { data: variants } = await db
      .from("product_variants")
      .select("id,name,is_active,inventory(on_hand,reserved),product:products(name,slug,status)")
      .in("id", variantIds);
    type V = { id: string; name: string | null; is_active: boolean;
      inventory: { on_hand: number; reserved: number } | null;
      product: { name: string; slug: string; status: string } | null };
    const ready = ((variants ?? []) as unknown as V[]).filter(
      (v) => v.is_active && v.product?.status === "published" && availableUnits(v.inventory) > 0,
    );
    let sent = 0;
    const unsubSecret = unsubscribeSecret();
    for (const v of ready) {
      const { data: pending } = await db.from("stock_alerts").select("id,email,customer_id")
        .eq("variant_id", v.id).is("notified_at", null).limit(500);
      if (!pending?.length) continue;
      const alerts = allowedAlerts(pending, await optedOutOf(db, pending));
      const done: string[] = [];
      for (const a of alerts) {
        const unsubscribeUrl = a.customer_id && unsubSecret
          ? `${SITE}/unsubscribe?c=${a.customer_id}&t=${unsubscribeToken(a.customer_id, unsubSecret)}` : null;
        const msg = renderBackInStock({ productName: v.product!.name, variantName: v.name, url: `${SITE}/products/${v.product!.slug}`, unsubscribeUrl });
        if (await sendEmail(a.email, msg, unsubscribeUrl ? { "List-Unsubscribe": `<${unsubscribeUrl}>` } : undefined)) done.push(a.id);
      }
      if (done.length) {
        await db.from("stock_alerts").update({ notified_at: new Date().toISOString() }).in("id", done);
        await db.from("audit_logs").insert({ actor, action: "stock_alert.notified", entity: "product_variants", entity_id: v.id, after: { count: done.length } });
        sent += done.length;
      }
    }
    return sent;
  } catch (e) {
    console.error("[stock-alerts] notify failed", e);
    return 0;
  }
}

/** Accounts among these alerts (by id or email) that switched back-in-stock emails off. */
async function optedOutOf(db: AdminDb, alerts: { email: string; customer_id: string | null }[]) {
  const ids = [...new Set(alerts.map((a) => a.customer_id).filter((id): id is string => Boolean(id)))];
  const emails = [...new Set(alerts.map((a) => a.email.toLowerCase()))];
  const out = { ids: [] as string[], emails: [] as string[] };
  const [byId, byEmail] = await Promise.all([
    ids.length ? db.from("customers").select("id").eq("back_in_stock_opt_out", true).in("id", ids) : null,
    db.from("customers").select("email").eq("back_in_stock_opt_out", true).in("email", emails),
  ]);
  for (const r of byId?.data ?? []) out.ids.push(r.id);
  for (const r of byEmail?.data ?? []) if (r.email) out.emails.push(r.email);
  return out;
}
