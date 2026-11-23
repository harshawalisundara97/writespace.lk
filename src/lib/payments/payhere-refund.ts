// PayHere Merchant API refund client (TASK-NEXT-001c). Pure apart from fetch,
// which is injectable, so it is unit testable without server-only.
// Spec: https://support.payhere.lk/api-&-mobile-sdk/refund-api
// 1. POST {base}/oauth/token  Basic base64(appId:appSecret), grant_type=client_credentials
// 2. POST {base}/payment/refund  Bearer token, JSON { payment_id, description, amount }
//    → { status: 1 | 0 | -1 | -2, msg, data: <refund number> | null }
// PayHere has no idempotency key; createRefund's pending refunds row is the guard.
import { formatPayhereAmount } from "./payhere-checkout";

export const PAYHERE_MERCHANT_API = {
  sandbox: "https://sandbox.payhere.lk/merchant/v1",
  live: "https://www.payhere.lk/merchant/v1",
} as const;

export interface PayhereApiCreds {
  appId: string;
  appSecret: string;
  sandbox: boolean;
}

export interface PayhereRefundRequest {
  paymentId: string;
  amountMinor: number;
  description: string;
}

type FetchFn = typeof fetch;

// Tokens live ~10 minutes; reuse one until shortly before expiry.
const tokenCache = new Map<string, { token: string; expiresAt: number }>();
const cacheKey = (c: PayhereApiCreds) => `${c.sandbox ? "sb" : "live"}:${c.appId}`;
const baseUrl = (c: PayhereApiCreds) => (c.sandbox ? PAYHERE_MERCHANT_API.sandbox : PAYHERE_MERCHANT_API.live);

/** Test hook: forget cached access tokens. */
export function clearPayhereTokenCache() {
  tokenCache.clear();
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error(`PayHere API returned a non-JSON response (HTTP ${res.status})`);
  }
}

const reason = (body: Record<string, unknown>, res: Response) =>
  String(body.msg ?? body.error_description ?? body.error ?? `HTTP ${res.status}`);

export async function getPayhereAccessToken(c: PayhereApiCreds, fetchFn: FetchFn = fetch, now = Date.now()): Promise<string> {
  const key = cacheKey(c);
  const hit = tokenCache.get(key);
  if (hit && hit.expiresAt > now) return hit.token;

  const res = await fetchFn(`${baseUrl(c)}/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${c.appId}:${c.appSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }).toString(),
  });
  const body = await readJson(res);
  const token = typeof body.access_token === "string" ? body.access_token : "";
  if (!res.ok || !token) throw new Error(`PayHere authorization failed: ${reason(body, res)}`);
  const ttl = typeof body.expires_in === "number" ? body.expires_in : 0;
  tokenCache.set(key, { token, expiresAt: now + Math.max(0, ttl - 30) * 1000 }); // 30 s margin
  return token;
}

/** Refund a captured PayHere payment (full or partial). Returns PayHere's refund number; throws on failure. */
export async function payhereRefund(
  c: PayhereApiCreds, r: PayhereRefundRequest, fetchFn: FetchFn = fetch,
): Promise<{ refundId: string }> {
  const payload = JSON.stringify({
    payment_id: r.paymentId,
    description: r.description.trim() || "Refund",
    amount: formatPayhereAmount(r.amountMinor),
  });

  const send = async () => {
    const token = await getPayhereAccessToken(c, fetchFn);
    const res = await fetchFn(`${baseUrl(c)}/payment/refund`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: payload,
    });
    return { res, body: await readJson(res) };
  };

  let { res, body } = await send();
  // Expired/revoked token: drop it and retry once with a fresh one.
  if (body.error === "invalid_token") {
    tokenCache.delete(cacheKey(c));
    ({ res, body } = await send());
  }

  if (body.status === 1 && body.data != null && body.data !== "") return { refundId: String(body.data) };
  throw new Error(`PayHere refund failed: ${reason(body, res)}`);
}
