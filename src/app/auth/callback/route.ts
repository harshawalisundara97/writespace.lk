import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { adoptGuestCart } from "@/lib/cart/adopt";
import { isCustomerBlocked } from "@/lib/auth/blocked";
import { DEFAULT_AFTER_SIGN_IN, nameFromMetadata, safeNextPath } from "@/lib/auth/oauth";

// OAuth / PKCE return leg (CUST-05). Supabase redirects here with ?code= after Google; we
// swap it for a session cookie, make sure the customers row is complete, pick up guest
// orders, then continue to ?next (same-site paths only).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const fail = (reason: string) => {
    console.error("[auth/callback]", reason);
    const to = new URL("/login", origin);
    to.searchParams.set("error", "oauth");
    if (next !== DEFAULT_AFTER_SIGN_IN) to.searchParams.set("next", next);
    return NextResponse.redirect(to);
  };

  if (!hasSupabase()) return fail("Supabase not configured");
  const code = searchParams.get("code");
  if (!code) return fail(searchParams.get("error_description") ?? searchParams.get("error") ?? "missing code");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return fail(error?.message ?? "no user");
  const user = data.user;
  // AUD-02: a blocked customer gets no session.
  if (await isCustomerBlocked(user.id)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=blocked", origin));
  }

  // New users get their customers row from the on_auth_user_created trigger (name from
  // Google's full_name). A Google identity with the same verified email as an existing
  // account is linked to it by Supabase (same user id, same row). Fill a missing name.
  // Best effort — none of this may block sign-in.
  try {
    const { data: customer } = await supabase.from("customers").select("full_name").eq("id", user.id).maybeSingle();
    const name = nameFromMetadata(user.user_metadata);
    if (customer && !customer.full_name && name) {
      await supabase.from("customers").update({ full_name: name }).eq("id", user.id);
    }
    // CUST-04: guest orders placed with this (verified) email while signed out.
    const { error: claimErr } = await supabase.rpc("claim_guest_orders");
    if (claimErr) console.error("[auth/callback] claim_guest_orders failed", claimErr.message);
    // Keep what they added while signed out (e.g. signing in from checkout).
    await adoptGuestCart(user.id);
  } catch (e) {
    console.error("[auth/callback] post-sign-in step failed", e);
  }

  return NextResponse.redirect(new URL(next, origin));
}
