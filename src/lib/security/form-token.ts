import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

// Issued with each checkout page and sent back with the order. It proves the page was really opened
// with this cart (bots posting straight to the server don't have one), and its random part is the
// order's idempotency key: one page can place at most one order, however often it is sent.
const MIN_AGE_MS = 1500; // nobody fills in checkout faster
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

function sign(nonce: string, at: string, cartId: string): string | null {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return secret ? createHmac("sha256", secret).update(`checkout-form-v1|${nonce}|${at}|${cartId}`).digest("base64url") : null;
}

/** Empty when the server has no secret; checkout then refuses. */
export function issueFormToken(cartId: string, now = Date.now()): string {
  const nonce = randomUUID();
  const sig = sign(nonce, String(now), cartId);
  return sig ? `${nonce}.${now}.${sig}` : "";
}

export function verifyFormToken(token: unknown, cartId: string, now = Date.now()): { ok: true; key: string } | { ok: false } {
  if (typeof token !== "string") return { ok: false };
  const [nonce, at, sig, extra] = token.split(".");
  if (!nonce || !/^\d{1,16}$/.test(at ?? "") || !sig || extra !== undefined) return { ok: false };
  const want = sign(nonce, at, cartId);
  if (!want) return { ok: false };
  const a = Buffer.from(sig), b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false };
  const age = now - Number(at);
  return age >= MIN_AGE_MS && age <= MAX_AGE_MS ? { ok: true, key: nonce } : { ok: false };
}
