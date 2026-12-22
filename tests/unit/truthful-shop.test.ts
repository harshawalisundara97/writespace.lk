// WS-003: what shoppers see must be true — pack totals, photo fallback, preview-site data.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const h = vi.hoisted(() => ({ live: false, row: {} as Record<string, unknown> }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ hasSupabase: () => h.live }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: null } }) },
    from: (table: string) => {
      const reviews = [{ id: "r", customer_id: "c", rating: 5, title: null, body: "Real", created_at: "2026-12-01", helpful_count: 0, verified: true, author_name: "Real B.", media: [] }];
      const q: Record<string, unknown> = {
        single: async () => ({ data: h.row }),
        limit: async () => ({ data: table === "reviews" ? reviews : [] }),
      };
      for (const m of ["select", "eq", "order"]) q[m] = () => q;
      return q;
    },
  }),
}));

import { bundleTotal, itemUnitMinor, itemVariant } from "@/lib/catalog/bundles";
import { getStoreSettings } from "@/lib/catalog/queries";
import { normalizeTiers, tierUnitPrice } from "@/lib/catalog/pricing-tiers";
import { getProductReviews } from "@/lib/reviews/queries";
import { demoBundles, demoProductReviews, demoProducts, demoSettings } from "@/lib/demo/data";
import { toStageProduct } from "@/lib/play/stage";
import { computeTotals } from "@/lib/pricing/cart-total";
import { availableDeliveryMethods, DEFAULT_DELIVERY_SETTINGS, DELIVERY_TIMES, DELIVERY_TIMES_SUMMARY } from "@/lib/checkout/delivery";
import { PhotoPlaceholder } from "@/components/store/photo-placeholder";
import type { BundleWithItems, CartLine } from "@/lib/types";

const CONTACT = ["support_email", "support_phone", "whatsapp", "address", "instagram_url", "facebook_url"] as const;

beforeEach(() => { h.live = false; h.row = {}; });
afterEach(() => vi.clearAllMocks());

// Priced the way getCartLines does: tiers applied per line quantity.
function cartSubtotal(b: BundleWithItems): number {
  const lines = b.items.map((it) => {
    const v = itemVariant(it)!;
    return { variant_id: v.id, product_id: it.product.id, quantity: it.quantity, available: 999,
      unit_price_minor: tierUnitPrice(v.price_minor, it.quantity, normalizeTiers(it.product.price_tiers)) } as unknown as CartLine;
  });
  return computeTotals(lines, [], { flat_shipping_minor: 0, free_shipping_threshold_minor: null, tax_rate_bps: 0 }).subtotal_minor;
}

describe("pack total", () => {
  it("equals the cart subtotal for every demo pack and ignores the uncharged pack price", () => {
    const packs = demoBundles();
    expect(packs.some((b) => b.bundle_price_minor != null)).toBe(true);
    for (const b of packs) expect(bundleTotal(b).totalMinor).toBe(cartSubtotal(b));
    const starter = packs.find((b) => b.id === "bun1")!;
    expect(bundleTotal(starter).totalMinor).toBe(509000);
    expect(starter.bundle_price_minor).toBe(459000);
  });

  it("includes a bulk price when the pack quantity reaches a tier", () => {
    const starter = demoBundles()[0];
    const notebook = starter.items.find((i) => i.product.id === "p3")!;
    const b = { ...starter, items: [{ ...notebook, quantity: 5 }] };
    expect(itemUnitMinor(b.items[0])).toBe(142500);
    expect(bundleTotal(b).totalMinor).toBe(712500);
    expect(bundleTotal(b).totalMinor).toBe(cartSubtotal(b));
  });
});

describe("photo fallback", () => {
  it("gives /play no picture when a product has none, and the real one when it has", () => {
    const p = demoProducts[0];
    expect(toStageProduct({ ...p, images: [] })!.imageUrl).toBeNull();
    expect(toStageProduct({ ...p, images: [{ url: "/images/gel-pens.jpg" }] })!.imageUrl).toBe("/images/gel-pens.jpg");
  });

  it("renders a labelled tile without any image address", () => {
    const html = renderToStaticMarkup(createElement(PhotoPlaceholder));
    expect(html).toContain("Photo coming soon");
    expect(html).not.toMatch(/url\(|<img|https?:\/\/(?!www\.w3\.org)/);
  });
});

describe("preview site data", () => {
  it("shows shoppers no sample contact details or reviews", async () => {
    const s = await getStoreSettings();
    for (const k of CONTACT) expect(s[k], k).toBeNull();
    expect(s.flat_shipping_minor).toBe(demoSettings.flat_shipping_minor);
    expect(await getProductReviews("p1")).toEqual([]);
  });

  it("keeps the samples available to the staff screens", () => {
    expect(demoSettings.support_phone).toBeTruthy();
    expect(demoProductReviews("p1").length).toBeGreaterThan(0);
  });

  it("shows real contact details and reviews with a database", async () => {
    h.live = true;
    h.row = { support_email: "real@example.test", support_phone: "+94 11 000 0000", address: "Real address" };
    expect(await getStoreSettings()).toMatchObject(h.row);
    expect((await getProductReviews("p1")).map((r) => r.author)).toEqual(["Real B."]);
  });
});

describe("delivery times", () => {
  it("uses the same ranges in the list, the sentence and checkout", () => {
    expect(DELIVERY_TIMES.map((d) => d.time)).toEqual(["1–2 working days", "2–4 working days", "3–6 working days"]);
    for (const d of DELIVERY_TIMES) expect(DELIVERY_TIMES_SUMMARY).toContain(d.time.split(" ")[0]);
    expect(availableDeliveryMethods(DEFAULT_DELIVERY_SETTINGS)[0].description).toBe(DELIVERY_TIMES_SUMMARY);
  });
});
