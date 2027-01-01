"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TOO_MANY, withinLimit } from "@/lib/security/rate-limit";
import { adoptGuestCart } from "@/lib/cart/adopt";
import { BLOCKED_MESSAGE, isCustomerBlocked } from "@/lib/auth/blocked";

export interface AuthResult { ok: boolean; error?: string }

export async function signIn(formData: FormData): Promise<AuthResult> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!(await withinLimit("sign_in", email))) return { ok: false, error: TOO_MANY };
  const supabase = await createClient();
  const { data: signedIn, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  // AUD-02: a blocked customer gets no session.
  if (signedIn.user && await isCustomerBlocked(signedIn.user.id)) {
    await supabase.auth.signOut();
    return { ok: false, error: BLOCKED_MESSAGE };
  }
  // CUST-04: pick up guest orders placed with this (verified) email while signed out.
  // Best effort — a failure must not block sign-in.
  await supabase.rpc("claim_guest_orders").then(
    ({ error: claimErr }) => { if (claimErr) console.error("[auth] claim_guest_orders failed", claimErr.message); },
    () => {},
  );
  // CUST-05: keep the signed-out cart (sign-in from checkout). Best effort.
  if (signedIn.user) await adoptGuestCart(signedIn.user.id).catch((e) => console.error("[auth] adoptGuestCart failed", e));
  return { ok: true };
}

export async function signUp(formData: FormData): Promise<AuthResult> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "");
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters" };
  if (!(await withinLimit("sign_up", email))) return { ok: false, error: TOO_MANY };
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email, password,
    options: { data: { full_name: fullName } },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const { hasSupabase } = await import("@/lib/env");
  if (!hasSupabase()) return { ok: true }; // demo: acknowledge without sending
  if (!(await withinLimit("password_reset", email))) return { ok: false, error: TOO_MANY };
  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl}/login` });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
