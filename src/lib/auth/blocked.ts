import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Shown wherever a blocked customer is refused (sign-in, checkout, reviews, votes, quotes). */
export const BLOCKED_MESSAGE = "This account has been blocked. Please contact us if you think this is a mistake.";

/** AUD-02: true when staff blocked this customer. Read with the service role (not user-editable). */
export async function isCustomerBlocked(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("customers").select("is_blocked").eq("id", userId).maybeSingle();
  return data?.is_blocked === true;
}
