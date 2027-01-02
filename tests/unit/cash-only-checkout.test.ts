// Online payment stays hidden and refused until a real gateway is fully configured.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const h = vi.hoisted(() => ({ lines: vi.fn(async () => []), admin: vi.fn(() => ({})) }));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: h.admin }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));
vi.mock("@/lib/auth/blocked", () => ({ BLOCKED_MESSAGE: "blocked", isCustomerBlocked: async () => false }));
vi.mock("@/lib/catalog/queries", () => ({ getActivePromotions: async () => [], getStoreSettings: async () => ({}) }));
vi.mock("@/lib/cart/actions", () => ({ getCartId: async () => null, getPromoCode: async () => null, getCartLines: h.lines }));

import { isOnlinePaymentReady } from "@/lib/payments/online";
import { createCheckout } from "@/lib/checkout/actions";
import { CheckoutClient } from "@/components/checkout/checkout-client";
import { DEFAULT_COD_SETTINGS } from "@/lib/checkout/cod";

const stripe = { PAYMENT_PROVIDER: "stripe", STRIPE_SECRET_KEY: "sk_live_x", STRIPE_WEBHOOK_SECRET: "whsec_x", NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_live_x" };
const payhere = { PAYMENT_PROVIDER: "payhere", PAYHERE_MERCHANT_ID: "1", PAYHERE_MERCHANT_SECRET: "s", PAYHERE_SANDBOX: "false" };

describe("isOnlinePaymentReady", () => {
  it("is off with nothing set, or when the provider is not named", () => {
    expect(isOnlinePaymentReady({})).toBe(false);
    expect(isOnlinePaymentReady({ ...stripe, PAYMENT_PROVIDER: undefined })).toBe(false);
    expect(isOnlinePaymentReady({ ...stripe, PAYMENT_PROVIDER: "other" })).toBe(false);
  });
  it("is off while any key is missing", () => {
    for (const k of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"]) expect(isOnlinePaymentReady({ ...stripe, [k]: "" })).toBe(false);
    for (const k of ["PAYHERE_MERCHANT_ID", "PAYHERE_MERCHANT_SECRET"]) expect(isOnlinePaymentReady({ ...payhere, [k]: undefined })).toBe(false);
  });
  it("is on when the named provider is complete", () => {
    expect(isOnlinePaymentReady(stripe)).toBe(true);
    expect(isOnlinePaymentReady(payhere)).toBe(true);
  });
  it("refuses test keys on the production site only", () => {
    const testStripe = { ...stripe, STRIPE_SECRET_KEY: "sk_test_x", NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_x" };
    expect(isOnlinePaymentReady(testStripe)).toBe(true);
    expect(isOnlinePaymentReady({ ...testStripe, VERCEL_ENV: "production" })).toBe(false);
    expect(isOnlinePaymentReady({ ...payhere, PAYHERE_SANDBOX: undefined, VERCEL_ENV: "production" })).toBe(false);
    expect(isOnlinePaymentReady({ ...payhere, VERCEL_ENV: "production" })).toBe(true);
  });
});

describe("createCheckout without a gateway", () => {
  const input = { full_name: "Ann Perera", email: "ann@example.test", phone: "0771234567", country: "LK", delivery_method: "pickup" };
  beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("PAYMENT_PROVIDER", ""); });
  afterEach(() => vi.unstubAllEnvs());
  it("refuses an online order, including one that names no method, before touching anything", async () => {
    for (const extra of [{ payment_method: "online" }, {}]) {
      expect(await createCheckout({ ...input, ...extra })).toEqual({ ok: false, error: "Online payment is not available. Please choose cash on delivery." });
    }
    expect(h.admin).not.toHaveBeenCalled();
    expect(h.lines).not.toHaveBeenCalled();
  });
});

describe("checkout page", () => {
  const html = (onlineEnabled: boolean, cod = {}) => renderToStaticMarkup(createElement(CheckoutClient, {
    lines: [], totals: { subtotal_minor: 1000, discount_minor: 0, shipping_minor: 0, tax_minor: 0, total_minor: 1000 }, deliveryTotals: {},
    deliveryMethods: [{ id: "standard", label: "Standard", description: "", needsAddress: true }], currency: "LKR", publishableKey: null, siteUrl: "",
    savedAddresses: [], defaultEmail: "", cod: { ...DEFAULT_COD_SETTINGS, cod_enabled: true, ...cod },
    gift: { gift_wrap_enabled: false, gift_wrap_fee_minor: 0 }, onlineEnabled,
  }));
  it("offers only cash on delivery, already chosen, with its fee in the total", () => {
    const out = html(false);
    expect(out).not.toMatch(/Pay online|Continue to payment/);
    expect(out).toContain("Cash on delivery fee");
    expect(out).toContain("Select your district");
    expect(out).toContain("Place order");
  });
  it("takes no order when cash on delivery is off or over the limit", () => {
    const off = html(false, { cod_enabled: false });
    expect(off).toContain("not taking orders");
    expect(off).toMatch(/<button[^>]*disabled[^>]*>(?:(?!<\/button>).)*Place order/);
    const over = html(false, { cod_max_order_minor: 10 });
    expect(over).toContain("above the cash on delivery limit");
    expect(over).toMatch(/<button[^>]*disabled[^>]*>(?:(?!<\/button>).)*Place order/);
  });
  it("offers both once a gateway is ready", () => {
    expect(html(true)).toMatch(/Pay online[\s\S]*Cash on delivery/);
  });
});
