import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { DEFAULT_PREFS, PREFS_COLUMNS, prefsFromRow, type NotificationPrefs, type PrefsRow } from "@/lib/account/notification-prefs";

/** Signed-in shopper's preferences (defaults in demo mode or without a row). */
export async function getMyNotificationPrefs(): Promise<NotificationPrefs> {
  if (!hasSupabase()) return { ...DEFAULT_PREFS };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ...DEFAULT_PREFS };
  const { data } = await supabase.from("customers").select(PREFS_COLUMNS).eq("id", user.id).maybeSingle();
  return prefsFromRow(data as Partial<PrefsRow> | null);
}

/** For the /unsubscribe page — call only after the token is verified. Null = unknown customer. */
export async function getPrefsForCustomer(customerId: string): Promise<NotificationPrefs | null> {
  if (!hasSupabase()) return { ...DEFAULT_PREFS };
  const { data } = await createAdminClient().from("customers").select(PREFS_COLUMNS).eq("id", customerId).maybeSingle();
  return data ? prefsFromRow(data as Partial<PrefsRow>) : null;
}
