"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkPerm } from "@/lib/auth/guards";
import { adjustStock } from "@/lib/admin/stock";

/** Add or remove units (`change` may be negative) with a reason. */
export async function adjustInventory(variantId: string, change: number, reason: string): Promise<{ ok: boolean; onHand?: number; error?: string }> {
  const perm = await checkPerm("inventory:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  if (!Number.isInteger(change) || change === 0) return { ok: false, error: "Enter a whole number that changes the stock" };
  const why = reason.trim().slice(0, 200);
  if (!why) return { ok: false, error: "Enter a reason for the change" };
  const db = createAdminClient();
  const res = await adjustStock(db, [{ variant_id: variantId, change }], ctx.userId, why);
  if (!res.ok) return { ok: false, error: res.error };
  const done = res.changes[0];
  await db.from("audit_logs").insert({
    actor: ctx.userId, action: "inventory.adjust", entity: "inventory", entity_id: variantId,
    before: { on_hand: done?.before }, after: { on_hand: done?.after, reason: why },
  });
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  return { ok: true, onHand: done?.after };
}
