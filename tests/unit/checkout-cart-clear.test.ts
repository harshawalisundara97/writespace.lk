// AUD-04: the cart is cleared after an order (COD placed / online paid), and failed
// order_items / payments inserts release the hold and cancel the order.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeDb, type FakeCall, type Responder } from "./helpers/fake-db";

const h = vi.hoisted(() => ({
  responder: null as unknown as Responder,
  rpc: vi.fn(async (_n: string, _a: unknown): Promise<{ error: { message: string } | null }> => ({ error: null })),
  intent: vi.fn(async (_i: unknown) => ({ providerPaymentId: "pi_1", clientSecret: "sec", provider: "stripe" })),
  confirm: vi.fn(async (_d: unknown) => {}),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ ...createFakeDb((c) => h.responder(c)).db, rpc: h.rpc }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));
vi.mock("@/lib/auth/blocked", () => ({ BLOCKED_MESSAGE: "blocked", isCustomerBlocked: async () => false }));
vi.mock("@/lib/email/order", () => ({ sendOrderConfirmation: h.confirm }));
vi.mock("@/lib/payments", () => ({ getPaymentProvider: () => ({ name: "stripe", createIntent: h.intent }) }));
vi.mock("@/lib/catalog/queries", () => ({
  getActivePromotions: async () => [],
  getStoreSettings: async () => ({
    currency: "LKR", flat_shipping_minor: 0, free_shipping_threshold_minor: 0, tax_rate_bps: 0, express_surcharge_minor: 0,
    cod_enabled: true, pickup_enabled: true,
  }),
}));
vi.mock("@/lib/cart/actions", () => ({
  getCartId: async () => "cart-1",
  getPromoCode: async () => null,
  getCartLines: async () => [
    { variant_id: "v1", product_name: "Pens", sku: "P1", unit_price_minor: 100_00, quantity: 2, available: 10 },
  ],
}));

import { createCheckout } from "@/lib/checkout/actions";
import { markPaid } from "@/lib/payments/order-payment";

let calls: FakeCall[];
const input = (payment_method: "online" | "cod") => ({
  full_name: "Ann Perera", email: "ann@example.test", phone: "0771234567", country: "LK",
  delivery_method: "pickup", payment_method,
});
const db = (fail: Partial<Record<"order_items" | "payments", true>> = {}): Responder => (c) => {
  calls.push(c);
  if (c.table === "orders" && c.op === "insert") return { data: { id: "o1", order_number: "WS-1" } };
  if (c.op === "insert" && fail[c.table as "order_items" | "payments"]) return { error: { message: "insert failed" } };
  if (c.table === "payments" && c.op === "insert") return { data: { id: "pay1" } };
  return { data: null };
};
const rpcNames = () => h.rpc.mock.calls.map((c) => c[0]);
const orderUpdate = () => calls.find((c) => c.table === "orders" && c.op === "update")?.payload;
const cartDelete = () => calls.find((c) => c.table === "cart_items" && c.op === "delete");

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon";
  calls = [];
  vi.clearAllMocks();
});

describe("createCheckout — cart clearing", () => {
  it("stores the cart on the order and clears the purchased lines after a COD order", async () => {
    h.responder = db();
    expect(await createCheckout(input("cod"))).toMatchObject({ ok: true, orderId: "o1", provider: "cod" });
    expect(calls.find((c) => c.table === "orders" && c.op === "insert")!.payload).toMatchObject({ cart_id: "cart-1" });
    expect(rpcNames()).toEqual(["reserve_stock", "commit_stock"]);
    expect(cartDelete()?.filters).toEqual([["cart_id", "cart-1"], ["variant_id:in", ["v1"]]]);
  });

  it("does not clear the cart when an online checkout only starts payment", async () => {
    h.responder = db();
    expect(await createCheckout(input("online"))).toMatchObject({ ok: true, orderId: "o1", clientSecret: "sec" });
    expect(cartDelete()).toBeUndefined();
  });
});

describe("createCheckout — insert failures", () => {
  it("order_items insert error: releases the hold, cancels the order, no payment", async () => {
    h.responder = db({ order_items: true });
    expect(await createCheckout(input("online"))).toEqual({ ok: false, error: "Could not create order. Please try again." });
    expect(rpcNames()).toEqual(["reserve_stock", "release_stock"]);
    expect(orderUpdate()).toMatchObject({ status: "cancelled", reserved_until: null });
    expect(calls.some((c) => c.table === "payments")).toBe(false);
    expect(h.intent).not.toHaveBeenCalled();
    expect(cartDelete()).toBeUndefined();
  });

  it("online payments insert error: releases, cancels, never calls the gateway", async () => {
    h.responder = db({ payments: true });
    expect(await createCheckout(input("online"))).toEqual({ ok: false, error: "Could not start payment. Please try again." });
    expect(rpcNames()).toEqual(["reserve_stock", "release_stock"]);
    expect(orderUpdate()).toMatchObject({ status: "cancelled" });
    expect(h.intent).not.toHaveBeenCalled();
  });

  it("COD payments insert error: releases before committing stock, keeps the cart", async () => {
    h.responder = db({ payments: true });
    expect(await createCheckout(input("cod"))).toEqual({ ok: false, error: "Could not place order. Please try again." });
    expect(rpcNames()).toEqual(["reserve_stock", "release_stock"]);
    expect(orderUpdate()).toMatchObject({ status: "cancelled" });
    expect(cartDelete()).toBeUndefined();
    expect(h.confirm).not.toHaveBeenCalled();
  });
});

describe("markPaid — cart clearing", () => {
  const paidDb = (order: Record<string, unknown> | null): Responder => (c) => {
    calls.push(c);
    if (c.table === "orders" && c.op === "select") return { data: order };
    if (c.table === "order_items") return { data: [{ variant_id: "v1", quantity: 2, product_name: "Pens", line_total_minor: 200_00 }] };
    return { data: null };
  };
  const fakeDb = () => ({ ...createFakeDb((c) => h.responder(c)).db, rpc: h.rpc }) as never;
  const order = { id: "o1", status: "pending_payment", order_number: "WS-1", email: "a@x.test", total_minor: 200_00, currency: "LKR" };

  it("clears the order's cart once paid", async () => {
    h.responder = paidDb({ ...order, cart_id: "cart-1" });
    await markPaid(fakeDb(), "o1", "pi_1", {});
    expect(cartDelete()?.filters).toEqual([["cart_id", "cart-1"], ["variant_id:in", ["v1"]]]);
  });

  it("skips clearing for orders without a cart and for already-handled orders", async () => {
    h.responder = paidDb({ ...order, cart_id: null });
    await markPaid(fakeDb(), "o1", "pi_1", {});
    h.responder = paidDb({ ...order, status: "paid", cart_id: "cart-1" });
    await markPaid(fakeDb(), "o1", "pi_1", {});
    expect(cartDelete()).toBeUndefined();
  });
});
