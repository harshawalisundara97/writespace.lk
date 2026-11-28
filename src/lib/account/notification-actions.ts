"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { PREFS_COLUMNS, prefsFromRow, prefsToRow, validatePrefs, type PrefsRow } from "@/lib/account/notification-prefs";

// CUST-08: account-page toggles. Audited as a consent record.
export async function updateNotificationPrefs(raw: unknown): Promise<{ ok: boolean; error?: string }> {
  if (!hasSupabase()) return { ok: false, error: "Demo mode — connect Supabase to save your preferences." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in" };

  const { data: current } = await supabase.from("customers").select(`phone,${PREFS_COLUMNS}`).eq("id", user.id).maybeSingle();
  const row = current as (Partial<PrefsRow> & { phone: string | null }) | null;
  const valid = validatePrefs(raw, row?.phone);
  if (!valid.ok) return { ok: false, error: valid.error };

  const after = prefsToRow(valid.prefs);
  const { error } = await supabase.from("customers").update(after).eq("id", user.id);
  if (error) return { ok: false, error: "Could not save your preferences. Please try again." };
  await createAdminClient().from("audit_logs").insert({
    actor: user.id, action: "customer.notification_prefs", entity: "customers", entity_id: user.id,
    before: row ? prefsToRow(prefsFromRow(row)) : null, after,
  });
  return { ok: true };
}
