"use server";

import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { hasSupabase } from "@/lib/env";
import { isResetToken, newPasswordSchema } from "@/lib/auth/password-reset";
import { TOO_MANY, withinLimit } from "@/lib/security/rate-limit";

/** `link`: the emailed link can't be used (again), so the visitor needs a new one. */
export interface ResetResult { ok: boolean; error?: string; link?: boolean }

const LINK_USED = "This reset link has expired or has already been used. Please request a new one.";
const TRY_AGAIN = "Something went wrong. Please try again.";

// Keeps no session: following a reset link must not sign anyone in, so blocked customers stay out.
const authClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

// Error codes only. Messages could carry an email address, and links and passwords must never be logged.
const logCode = (step: string, e: { code?: string; status?: number }) =>
  console.error("[password-reset]", step, e.code ?? e.status ?? "unknown");

export async function requestPasswordReset(email: string): Promise<ResetResult> {
  const parsed = z.string().trim().email().max(254).safeParse(email);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address" };
  if (!hasSupabase()) return { ok: true }; // demo: acknowledge without sending
  if (!(await withinLimit("password_reset", parsed.data))) return { ok: false, error: TOO_MANY };
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  // Sent after the reply, and failures are only logged: some errors and delays happen only
  // for real accounts, so either would reveal who has one.
  after(async () => {
    try {
      const { error } = await authClient().auth.resetPasswordForEmail(parsed.data, { redirectTo: `${siteUrl}/reset-password` });
      if (error) logCode("request", error);
    } catch {
      logCode("request", {});
    }
  });
  return { ok: true };
}

export async function resetPassword(input: { token: string; password: string; confirm: string }): Promise<ResetResult> {
  // Everything we can refuse is refused before the link is used up.
  if (!isResetToken(input?.token)) return { ok: false, link: true, error: LINK_USED };
  const parsed = newPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  if (!hasSupabase()) return { ok: false, error: "Password reset isn't available in demo mode" };
  if (!(await withinLimit("password_set"))) return { ok: false, error: TOO_MANY };

  const { auth } = authClient();
  try {
    const { data, error } = await auth.verifyOtp({ token_hash: input.token, type: "recovery" });
    if (error || !data.session) {
      // 403: expired, used or made up; Supabase doesn't say which. Anything else didn't use the link.
      if (!error || error.status === 403) return { ok: false, link: true, error: LINK_USED };
      logCode("verify", error);
      return { ok: false, error: TRY_AGAIN };
    }
  } catch {
    logCode("verify", {});
    return { ok: false, error: TRY_AGAIN };
  }

  // The link is now used up, so from here every failure needs a new one.
  try {
    const { error } = await auth.updateUser({ password: parsed.data.password });
    // Choosing the current password again is fine: it's the one they'll sign in with.
    if (error && error.code !== "same_password") {
      logCode("update", error);
      return {
        ok: false, link: true,
        error: error.code === "weak_password"
          ? "That password is too easy to guess. Please request a new link and choose a stronger one."
          : "We couldn't change your password. Please request a new link and try again.",
      };
    }
    return { ok: true };
  } catch {
    logCode("update", {});
    return { ok: false, link: true, error: "We couldn't change your password. Please request a new link and try again." };
  } finally {
    // Sign out every device, including anyone who knew the old password.
    await auth.signOut({ scope: "global" }).then(({ error }) => { if (error) logCode("sign-out", error); }, () => logCode("sign-out", {}));
  }
}
