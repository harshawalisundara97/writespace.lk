import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type AdminDb = ReturnType<typeof createAdminClient>;

/** Note on the order whether its email was accepted for sending (shown in admin and used by the confirmation page). */
export async function recordOrderEmail(db: AdminDb, orderId: string, kind: "confirmation" | "shipped", sent: boolean): Promise<void> {
  await db.from("audit_logs").insert({
    action: sent ? "order.email_sent" : "order.email_failed", entity: "orders", entity_id: orderId, after: { kind },
  });
}
