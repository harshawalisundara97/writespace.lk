import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  payhereRefund, getPayhereAccessToken, clearPayhereTokenCache, PAYHERE_MERCHANT_API,
} from "@/lib/payments/payhere-refund";

vi.mock("server-only", () => ({}));

const creds = { appId: "4OVx", appSecret: "4TnJ", sandbox: true };
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const tokenOk = (t = "tok-1", expires_in = 599) => json({ access_token: t, token_type: "bearer", expires_in, scope: "SANDBOX" });

type Call = { url: string; init: RequestInit };
function mockFetch(...responses: Response[]) {
  const calls: Call[] = [];
  const fn = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const r = responses.shift();
    if (!r) throw new Error("unexpected fetch");
    return r;
  });
  return { fn: fn as unknown as typeof fetch, calls };
}
const header = (c: Call, k: string) => (c.init.headers as Record<string, string>)[k];

beforeEach(() => clearPayhereTokenCache());

describe("getPayhereAccessToken", () => {
  it("POSTs client_credentials with Basic base64(appId:appSecret)", async () => {
    const m = mockFetch(tokenOk());
    expect(await getPayhereAccessToken(creds, m.fn)).toBe("tok-1");
    expect(m.calls[0].url).toBe(`${PAYHERE_MERCHANT_API.sandbox}/oauth/token`);
    expect(m.calls[0].init.method).toBe("POST");
    expect(header(m.calls[0], "Authorization")).toBe(`Basic ${Buffer.from("4OVx:4TnJ").toString("base64")}`);
    expect(header(m.calls[0], "Content-Type")).toBe("application/x-www-form-urlencoded");
    expect(m.calls[0].init.body).toBe("grant_type=client_credentials");
  });

  it("caches the token until shortly before expiry", async () => {
    const m = mockFetch(tokenOk("a", 600), tokenOk("b", 600));
    const t0 = 1_000_000;
    expect(await getPayhereAccessToken(creds, m.fn, t0)).toBe("a");
    expect(await getPayhereAccessToken(creds, m.fn, t0 + 500_000)).toBe("a");
    expect(await getPayhereAccessToken(creds, m.fn, t0 + 571_000)).toBe("b"); // past 600-30 s
    expect(m.calls).toHaveLength(2);
  });

  it("uses the live host when not sandbox", async () => {
    const m = mockFetch(tokenOk());
    await getPayhereAccessToken({ ...creds, sandbox: false }, m.fn);
    expect(m.calls[0].url).toBe("https://www.payhere.lk/merchant/v1/oauth/token");
  });

  it("throws on a rejected app", async () => {
    const m = mockFetch(json({ error: "invalid_client", error_description: "Bad client credentials" }, 401));
    await expect(getPayhereAccessToken(creds, m.fn)).rejects.toThrow(/authorization failed: Bad client credentials/);
  });
});

describe("payhereRefund", () => {
  it("sends payment_id, description and a two-decimal amount with the bearer token", async () => {
    const m = mockFetch(tokenOk(), json({ status: 1, msg: "Successfully processed the refund", data: 560034010257 }));
    const r = await payhereRefund(creds, { paymentId: "320027150501", amountMinor: 10050, description: "Out of stock" }, m.fn);
    expect(r).toEqual({ refundId: "560034010257" });
    const call = m.calls[1];
    expect(call.url).toBe(`${PAYHERE_MERCHANT_API.sandbox}/payment/refund`);
    expect(header(call, "Authorization")).toBe("Bearer tok-1");
    expect(header(call, "Content-Type")).toBe("application/json");
    expect(JSON.parse(call.init.body as string)).toEqual({
      payment_id: "320027150501", description: "Out of stock", amount: "100.50",
    });
  });

  it("defaults an empty description", async () => {
    const m = mockFetch(tokenOk(), json({ status: 1, data: 1 }));
    await payhereRefund(creds, { paymentId: "p", amountMinor: 100, description: "  " }, m.fn);
    expect(JSON.parse(m.calls[1].init.body as string).description).toBe("Refund");
  });

  it.each([
    [{ status: -1, msg: "Error processing refund", data: null }, /Error processing refund/],
    [{ status: 0, msg: "Error initiating refund", data: null }, /Error initiating refund/],
    [{ status: -2, msg: "Authentication error", data: null }, /Authentication error/],
  ])("throws on PayHere status %o", async (body, msg) => {
    const m = mockFetch(tokenOk(), json(body));
    await expect(payhereRefund(creds, { paymentId: "p", amountMinor: 100, description: "x" }, m.fn)).rejects.toThrow(msg);
  });

  it("throws on a domain denial (HTTP 401)", async () => {
    const m = mockFetch(tokenOk(), json({ status: -1, msg: "Access denied for the domain", data: null }, 401));
    await expect(payhereRefund(creds, { paymentId: "p", amountMinor: 100, description: "x" }, m.fn))
      .rejects.toThrow(/Access denied for the domain/);
  });

  it("refreshes an expired token once and retries", async () => {
    const m = mockFetch(
      tokenOk("old"),
      json({ error: "invalid_token", error_description: "Access token expired: old" }, 401),
      tokenOk("new"),
      json({ status: 1, data: 42 }),
    );
    expect(await payhereRefund(creds, { paymentId: "p", amountMinor: 100, description: "x" }, m.fn)).toEqual({ refundId: "42" });
    expect(header(m.calls[3], "Authorization")).toBe("Bearer new");
  });

  it("throws on a non-JSON response", async () => {
    const m = mockFetch(tokenOk(), new Response("<html>502</html>", { status: 502 }));
    await expect(payhereRefund(creds, { paymentId: "p", amountMinor: 100, description: "x" }, m.fn)).rejects.toThrow(/non-JSON.*502/);
  });
});

describe("payhereProvider.refund", () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; vi.unstubAllGlobals(); });

  it("requires the Business App credentials", async () => {
    delete process.env.PAYHERE_APP_ID;
    delete process.env.PAYHERE_APP_SECRET;
    const { payhereProvider } = await import("@/lib/payments/payhere");
    await expect(payhereProvider.refund({ providerPaymentId: "p", amountMinor: 100, idempotencyKey: "k" }))
      .rejects.toThrow(/PAYHERE_APP_ID and PAYHERE_APP_SECRET/);
  });

  it("maps a successful refund to succeeded via global fetch", async () => {
    process.env.PAYHERE_APP_ID = "id";
    process.env.PAYHERE_APP_SECRET = "secret";
    process.env.PAYHERE_SANDBOX = "true";
    const m = mockFetch(tokenOk(), json({ status: 1, data: 7 }));
    vi.stubGlobal("fetch", m.fn);
    const { payhereProvider } = await import("@/lib/payments/payhere");
    expect(await payhereProvider.refund({ providerPaymentId: "p", amountMinor: 500, idempotencyKey: "k", reason: "Damaged" }))
      .toEqual({ providerRefundId: "7", status: "succeeded" });
    expect(JSON.parse(m.calls[1].init.body as string)).toMatchObject({ payment_id: "p", amount: "5.00", description: "Damaged" });
  });
});
