"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { unsubscribeSecret, verifyUnsubscribeToken } from "@/lib/cart/abandoned";
import { PREFS_COLUMNS, emailPrefsSchema, emailPrefsToRow, prefsFromRow, type PrefsRow } from "@/lib/account/notification-prefs";

// /unsubscribe (CUST-08): the signed link from a cart reminder or back-in-stock
// email edits the same flags as the account page — email kinds only.
export async function saveEmailPreferences(customerId: string, token: string, raw: unknown): Promise<{ ok: boolean; error?: string }> {
  if (!verifyUnsubscribeToken(customerId, token, unsubscribeSecret())) return { ok: false, error: "This unsubscribe link is invalid or has expired." };
  const parsed = emailPrefsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Invalid preferences" };
  if (!hasSupabase()) return { ok: false, error: "Demo mode — connect Supabase to save changes." };
  const db = createAdminClient();
  const { data: current } = await db.from("customers").select(PREFS_COLUMNS).eq("id", customerId).maybeSingle();
  if (!current) return { ok: false, error: "This unsubscribe link is invalid or has expired." };
  const after = emailPrefsToRow(parsed.data);
  const { error } = await db.from("customers").update(after).eq("id", customerId);
  if (error) return { ok: false, error: "Could not update your preferences. Please try again." };
  await db.from("audit_logs").insert({
    actor: customerId, action: "customer.email_prefs_via_link", entity: "customers", entity_id: customerId,
    before: emailPrefsToRow(prefsFromRow(current as Partial<PrefsRow>)), after,
  });
  return { ok: true };
}
