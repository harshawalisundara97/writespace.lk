import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { notifyBackInStock } from "@/lib/stock-alerts/notify";

type AdminDb = ReturnType<typeof createAdminClient>;

export type StockItem = { variant_id: string; change: number } | { variant_id: string; set_to: number };
export interface StockChange { variant_id: string; before: number; after: number }

/**
 * The only way staff actions change stock: locked, all-or-nothing and recorded in
 * inventory_ledger (migration 0034). Emails shoppers waiting on anything that went up.
 */
export async function adjustStock(
  db: AdminDb, items: StockItem[], who: string, why: string,
): Promise<{ ok: true; changes: StockChange[] } | { ok: false; error: string }> {
  if (items.length === 0) return { ok: true, changes: [] };
  const { data, error } = await db.rpc("adjust_stock", { items, who, why });
  if (error) return { ok: false, error: error.message };
  const changes = (data ?? []) as StockChange[];
  const up = changes.filter((c) => c.after > c.before).map((c) => c.variant_id);
  if (up.length) await notifyBackInStock(db, up, who);
  return { ok: true, changes };
}
