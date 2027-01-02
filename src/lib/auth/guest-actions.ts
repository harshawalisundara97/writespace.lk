"use server";

import { z } from "zod";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { TOO_MANY, withinLimit } from "@/lib/security/rate-limit";
import { canOfferGuestAccount, signUpOutcome, type GuestSignUpOutcome } from "@/lib/auth/guest-account";

const input = z.object({
  orderId: z.string().uuid(),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

// Creates an account for the email ON THE ORDER (never a client-supplied one). Guest orders are
// attached by the database once that email is verified (migration 0026), not here.
export async function saveGuestDetails(orderId: string, password: string): Promise<GuestSignUpOutcome> {
  if (!hasSupabase()) return { ok: false, state: "error", error: "Accounts aren't available in demo mode." };
  const parsed = input.safeParse({ orderId, password });
  if (!parsed.success) return { ok: false, state: "error", error: parsed.error.issues[0]?.message ?? "Invalid input" };
  if (!(await withinLimit("guest_account", parsed.data.orderId))) return { ok: false, state: "error", error: TOO_MANY };

  const supabase = await createClient();
  const { data: { user: current } } = await supabase.auth.getUser();

  const { data: order } = await createAdminClient()
    .from("orders")
    .select("customer_id, email, shipping_address")
    .eq("id", parsed.data.orderId)
    .maybeSingle();
  if (!order || !canOfferGuestAccount(order, Boolean(current))) {
    return { ok: false, state: "error", error: "This order can't be saved to a new account." };
  }

  const address = (order.shipping_address ?? {}) as { full_name?: string };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    email: order.email,
    password: parsed.data.password,
    options: {
      data: { full_name: address.full_name ?? "" },
      emailRedirectTo: `${siteUrl}/login?verified=1`,
    },
  });
  return signUpOutcome({ error: error ? { message: error.message, code: error.code } : null, user: data.user, session: data.session });
}
