// Fake and duplicate order protection, server side.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createFakeDb, type FakeCall } from "./helpers/fake-db";

const h = vi.hoisted(() => ({
  lines: [] as unknown[], cartId: "cart-1" as string | null, existing: null as unknown, placed: null as unknown,
  place: { data: null as unknown, error: null as { message: string } | null }, allowed: true as boolean | "error",
  rpc: [] as [string, Record<string, unknown>][], sent: 0, calls: [] as unknown[], ip: "203.0.113.7" as string | null,
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers(h.ip ? { "x-forwarded-for": `${h.ip}, 10.0.0.1` } : {}) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    ...createFakeDb((c: FakeCall) => { h.calls.push(c); return { data: c.table === "orders" && c.op === "select" ? h.existing : null }; }).db,
    rpc: async (n: string, a: Record<string, unknown>) => {
      h.rpc.push([n, a]);
      if (n === "take_rate_limit") return h.allowed === "error" ? { data: null, error: { message: "down" } } : { data: h.allowed, error: null };
      return h.place;
    },
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));
vi.mock("@/lib/auth/blocked", () => ({ BLOCKED_MESSAGE: "blocked", isCustomerBlocked: async () => false }));
vi.mock("@/lib/email/order", () => ({ sendOrderConfirmation: async () => { h.sent++; return true; } }));
vi.mock("@/lib/catalog/queries", () => ({
  getActivePromotions: async () => [],
  getStoreSettings: async () => ({ currency: "LKR", flat_shipping_minor: 0, free_shipping_threshold_minor: 0, tax_rate_bps: 0, express_surcharge_minor: 0, cod_enabled: true, pickup_enabled: true }),
}));
vi.mock("@/lib/cart/actions", () => ({ getCartId: async () => h.cartId, getPromoCode: async () => null, getCartLines: async () => h.lines }));

import { createCheckout } from "@/lib/checkout/actions";
import { issueFormToken, verifyFormToken } from "@/lib/security/form-token";
import { withinLimit } from "@/lib/security/rate-limit";
import { phoneSchema } from "@/lib/validation/phone";

const LINE = { variant_id: "v1", product_name: "Pens", sku: "P1", unit_price_minor: 10000, quantity: 2, available: 10 };
const NOW = 1_800_000_000_000;
const input = (over = {}) => ({
  full_name: "Ann Perera", email: "ann@example.test", phone: "+94 77 123 4567", country: "LK", delivery_method: "pickup", payment_method: "cod",
  form_token: issueFormToken("cart-1", NOW - 10_000), ...over,
});
const rpcs = (n: string) => h.rpc.filter(([x]) => x === n);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test"); vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "a"); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "secret");
  Object.assign(h, { lines: [LINE], cartId: "cart-1", existing: null, allowed: true, rpc: [], sent: 0, calls: [], ip: "203.0.113.7",
    place: { data: { id: "o1", order_number: "WS-20270101-123456", duplicate: false }, error: null } });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe("phone numbers", () => {
  it("accepts Sri Lankan mobiles and landlines, saved one way", () => {
    for (const p of ["0771234567", "077 123 4567", "+94 77 123 4567", "0094771234567", "94771234567", "771234567", "(077) 123-4567"]) expect(phoneSchema.parse(p)).toBe("0771234567");
    expect(phoneSchema.parse("011 2345678")).toBe("0112345678");
  });
  it("refuses anything else", () => {
    for (const p of ["aaaaaaa", "", "1234567", "0791234567", "0001234567", "07712345678", "077123456", "0770000000", "+1 202 555 0100", "077123456a", "0771234567; drop", "0191234567"]) {
      expect([p, phoneSchema.safeParse(p).success]).toEqual([p, false]);
    }
  });
  it("is enforced by checkout, before anything is touched", async () => {
    expect(await createCheckout(input({ phone: "aaaaaaa" }))).toMatchObject({ ok: false, error: expect.stringMatching(/phone/i) });
    expect(h.rpc).toEqual([]);
  });
});

describe("checkout page token", () => {
  it("works once issued, for that cart only", () => {
    const t = issueFormToken("cart-1", NOW - 5000);
    expect(verifyFormToken(t, "cart-1")).toMatchObject({ ok: true });
    expect(verifyFormToken(t, "cart-2")).toMatchObject({ ok: false });
    expect(verifyFormToken(t.slice(0, -2) + "zz", "cart-1")).toMatchObject({ ok: false });
    const [n, , sig] = t.split(".");
    expect(verifyFormToken(`${n}.${NOW - 9000}.${sig}`, "cart-1")).toMatchObject({ ok: false });
    for (const bad of ["", "a.b.c", "..", undefined, 5]) expect(verifyFormToken(bad, "cart-1")).toMatchObject({ ok: false });
  });
  it("refuses instant, expired and future ones", () => {
    for (const at of [NOW - 200, NOW - 25 * 3600_000, NOW + 60_000]) expect(verifyFormToken(issueFormToken("cart-1", at), "cart-1")).toMatchObject({ ok: false });
  });
  it("refuses everything when the server has no secret", () => {
    const t = issueFormToken("cart-1", NOW - 5000);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(verifyFormToken(t, "cart-1")).toMatchObject({ ok: false });
    expect(issueFormToken("cart-1")).toBe("");
  });
});

describe("bots", () => {
  it("an order without a real page token, or with the trap field filled, is refused and not reported as placed", async () => {
    for (const over of [{ form_token: undefined }, { form_token: "x" }, { website: "http://spam" }, { form_token: issueFormToken("cart-1", NOW) }]) {
      expect(await createCheckout(input(over))).toMatchObject({ ok: false });
    }
    expect(rpcs("place_cod_order")).toEqual([]);
    expect(h.sent).toBe(0);
  });
});

describe("request limits", () => {
  it("stops checkout, and also when the limiter itself is down", async () => {
    for (const a of [false, "error"] as const) {
      h.allowed = a;
      expect(await createCheckout(input())).toMatchObject({ ok: false, error: expect.stringMatching(/too many|try again/i) });
    }
    expect(rpcs("place_cod_order")).toEqual([]);
  });
  it("counts by visitor address and subject, and stores neither", async () => {
    await withinLimit("track", "WS-1");
    const keys = rpcs("take_rate_limit").map(([, a]) => String(a.p_key));
    expect(new Set(keys).size).toBe(2);
    expect(keys.join()).not.toMatch(/203\.0\.113|WS-1/);
    h.rpc = []; h.ip = "203.0.113.8"; await withinLimit("track", "ws-1 ");
    const other = rpcs("take_rate_limit").map(([, a]) => String(a.p_key));
    expect(other[0]).not.toBe(keys[0]);
    expect(other[1]).toBe(keys[1]);
  });
});

describe("placing a cash order", () => {
  it("uses one database call with the page's key and normalised phone, then emails", async () => {
    expect(await createCheckout(input())).toEqual({ ok: true, orderId: "o1", provider: "cod" });
    const [[, a]] = rpcs("place_cod_order");
    expect(a).toMatchObject({ p_cart: "cart-1", p_lines: [{ variant_id: "v1", quantity: 2, unit_price_minor: 10000, product_name: "Pens", sku: "P1" }] });
    expect(a.p_order).toMatchObject({ total_minor: 20000 + 15000, subtotal_minor: 20000, cod_fee_minor: 15000, shipping_address: { phone: "0771234567" } });
    expect(h.rpc.map(([n]) => n)).not.toContain("reserve_stock");
    expect(h.sent).toBe(1);
  });
  it("sends the same key for the same page and a different one for another page", async () => {
    const same = input();
    await createCheckout(same); await createCheckout(same); await createCheckout(input());
    const keys = rpcs("place_cod_order").map(([, a]) => a.p_key);
    expect(keys[0]).toBe(keys[1]); expect(keys[2]).not.toBe(keys[0]);
  });
  it("a repeat returns the first order without a second email", async () => {
    h.place.data = { id: "o1", order_number: "WS-1", duplicate: true };
    expect(await createCheckout(input())).toMatchObject({ ok: true, orderId: "o1" });
    expect(h.sent).toBe(0);
  });
  it("a retry after the reply was lost finds the order although the cart is now empty", async () => {
    h.lines = []; h.existing = { id: "o1" };
    expect(await createCheckout(input())).toEqual({ ok: true, orderId: "o1", provider: "cod" });
    expect(rpcs("place_cod_order")).toEqual([]);
  });
  it("an old page never passes off the previous order as a new one", async () => {
    h.existing = { id: "o1" };
    expect(await createCheckout(input())).toMatchObject({ ok: false, error: expect.stringMatching(/reload/i) });
  });
  it("every database refusal is an error, never success, and sends nothing", async () => {
    const seen = new Set<string>();
    for (const m of ["OUT_OF_STOCK", "CART_CHANGED", "TOO_MANY_ORDERS", "NOT_FOR_SALE", "NOT_ENOUGH_POINTS", "BAD_ORDER", "connection lost"]) {
      h.place = { data: null, error: { message: m } };
      const r = await createCheckout(input());
      expect(r).toMatchObject({ ok: false }); expect(r.orderId).toBeUndefined(); expect(r.error).not.toContain(m);
      seen.add(r.error!);
    }
    expect(seen.size).toBeGreaterThanOrEqual(6);
    h.place = { data: null, error: null };
    expect(await createCheckout(input())).toMatchObject({ ok: false });
    expect(h.sent).toBe(0);
  });
});
