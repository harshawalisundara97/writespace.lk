import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const TOO_MANY = "Too many attempts. Please wait a while and try again.";

const MIN = 60, HOUR = 3600;
// [requests, seconds]. Mobile networks put many customers behind one address, so "visitor" is generous;
// "subject" (an email, an order number) is strict. Cash orders are also capped per phone and email (0036).
const LIMITS = {
  checkout: { visitor: [20, 10 * MIN] },
  quote: { visitor: [10, HOUR], subject: [5, HOUR] },
  quote_accept: { visitor: [20, 10 * MIN] },
  contact: { visitor: [10, HOUR], subject: [5, HOUR] },
  track: { visitor: [30, 10 * MIN], subject: [10, HOUR] },
  stock_alert: { visitor: [30, HOUR], subject: [20, HOUR] },
  sign_in: { visitor: [50, 15 * MIN], subject: [10, 15 * MIN] },
  sign_up: { visitor: [20, HOUR], subject: [5, HOUR] },
  password_reset: { visitor: [20, HOUR], subject: [3, HOUR] },
  password_set: { visitor: [20, HOUR] },
  guest_account: { visitor: [20, HOUR], subject: [5, HOUR] },
} satisfies Record<string, { visitor: [number, number]; subject?: [number, number] }>;

export type LimitedAction = keyof typeof LIMITS;

// On Vercel this header is set by Vercel itself, so a visitor can't choose it.
async function visitorAddress(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

// A keyed hash, so the table never holds an address, email or order number.
const hash = (v: string) => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(v).digest("base64url").slice(0, 32);

/** Counts this request. False when over a limit, or when the limit can't be checked. */
export async function withinLimit(action: LimitedAction, subject?: string): Promise<boolean> {
  if (!hasSupabase()) return true; // sample mode stores and sends nothing
  try {
    const rule: { visitor: [number, number]; subject?: [number, number] } = LIMITS[action];
    const checks: [string, [number, number]][] = [[`${action}:v:${hash(await visitorAddress())}`, rule.visitor]];
    if (subject && rule.subject) checks.push([`${action}:s:${hash(subject.trim().toLowerCase())}`, rule.subject]);
    const db = createAdminClient();
    const results = await Promise.all(checks.map(([p_key, [p_max, p_window]]) => db.rpc("take_rate_limit", { p_key, p_max, p_window })));
    const failed = results.find((r) => r.error);
    if (failed) console.error("[rate-limit]", action, failed.error?.message);
    return results.every((r) => !r.error && r.data === true);
  } catch (e) {
    console.error("[rate-limit]", action, e instanceof Error ? e.message : e);
    return false;
  }
}
