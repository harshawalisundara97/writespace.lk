// WS-003: what a shopper sees must be true — photos, pack prices, policies, preview label.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createElement, type ComponentProps, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { BundleWithItems, ProductWithVariants } from "@/lib/types";

const db = vi.hoisted(() => ({ settings: null as Record<string, unknown> | null }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/i18n/seo-server", () => ({ localeAlternates: async () => ({}) }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: db.settings }) }) }) }),
  }),
}));

import { bundlePricing, bundleItemUnitMinor } from "@/lib/catalog/bundles";
import { demoBundles, demoProductReviews, demoSettings } from "@/lib/demo/data";
import { getStoreSettings } from "@/lib/catalog/queries";
import { getProductReviews } from "@/lib/reviews/queries";
import { getAdminReviews } from "@/lib/admin/catalog-queries";
import { toStageProduct } from "@/lib/play/stage";
import { availableDeliveryMethods, DEFAULT_DELIVERY_SETTINGS } from "@/lib/checkout/delivery";
import { messagesFor } from "@/lib/i18n/dictionaries";
import { tierUnitPrice } from "@/lib/catalog/pricing-tiers";
import { ProductPhoto } from "@/components/store/product-photo";
import { ProductGallery } from "@/components/store/product-gallery";
import { HomeAd } from "@/components/store/home/home-ad";
import { BundleCard } from "@/components/store/bundle-card";
import { PreviewLabel } from "@/components/store/preview-label";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import ReturnsPage from "@/app/returns/page";
import FaqPage from "@/app/faq/page";
import ShippingPage from "@/app/shipping/page";
import AboutPage from "@/app/about/page";
import TermsPage from "@/app/terms/page";

const html = <P extends object>(c: ComponentType<P>, props: P) => renderToStaticMarkup(createElement(c, props));
/** Markup as plain text, so assertions read like what the shopper sees. */
const text = (markup: string) =>
  markup.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

function setDatabase(on: boolean) {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", on ? "http://localhost:54321" : "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", on ? "anon" : "");
}
beforeEach(() => { db.settings = null; setDatabase(false); });
afterEach(() => vi.unstubAllEnvs());

describe("photo fallback", () => {
  it("shows the real photo when there is one", () => {
    const out = html(ProductPhoto, { url: "/images/gel-pens.jpg" });
    expect(out).toContain("/images/gel-pens.jpg");
    expect(out).not.toContain("Photo coming soon");
  });
  it("shows a neutral tile, never another picture, when there is none", () => {
    for (const url of [null, undefined, ""]) {
      const out = html(ProductPhoto, { url });
      expect(out).toContain("Photo coming soon");
      expect(out).not.toMatch(/url\(|<img/);
    }
  });
  it("gives the gallery one tile and no thumbnails for a product without photos", () => {
    const out = html(ProductGallery, { images: [], name: "Pen" });
    expect(out.match(/Photo coming soon/g)).toHaveLength(1);
    expect(out).not.toMatch(/url\(|<button/);
  });
  it("shows home page adverts without a stand-in picture", () => {
    const ad = (id: string) => ({ id, title: `Ad ${id}`, image_url: null, link_url: null, placement: "home_ad" as const, position: 1 });
    const out = html(HomeAd, { banners: [ad("a"), ad("b")] });
    expect(out).toContain("Ad a");
    expect(out).toContain("Ad b");
    expect(out).not.toContain("url(");
  });
  it("passes a missing photo through to /play as missing", () => {
    const product = demoBundles()[0].items[0].product as ProductWithVariants;
    expect(toStageProduct({ ...product, images: [] })?.imageUrl).toBeNull();
    expect(toStageProduct({ ...product, images: [{ url: "/images/gel-pens.jpg" }] })?.imageUrl).toBe("/images/gel-pens.jpg");
  });
});

describe("pack price", () => {
  // The cart charges each line at its own (quantity-tier) unit price.
  const cartTotal = (b: BundleWithItems) => b.items.reduce((sum, it) => {
    const v = it.variant ?? it.product.product_variants[0];
    return sum + tierUnitPrice(v.price_minor, it.quantity, it.product.price_tiers) * it.quantity;
  }, 0);
  const starter = () => demoBundles().find((b) => b.slug === "grade-1-3-starter-pack")!;

  it("is the total the cart will charge, ignoring the curated price", () => {
    expect(starter().bundle_price_minor).toBe(459000);
    expect(bundlePricing(starter())).toEqual({ totalMinor: 509000, currency: "LKR" });
    for (const b of demoBundles()) expect(bundlePricing(b).totalMinor).toBe(cartTotal(b));
  });
  it("applies the same quantity discount as the cart", () => {
    const notebook = starter().items.find((i) => i.product.slug === "a5-dotted-notebook")!; // 5+ → 5% off
    const five = { ...starter(), items: [{ ...notebook, quantity: 5 }] };
    expect(bundleItemUnitMinor(five.items[0])).toBe(142500);
    expect(bundlePricing(five).totalMinor).toBe(712500);
    expect(bundlePricing(five).totalMinor).toBe(cartTotal(five));
  });
  it("shows that total on the pack card and claims no saving", () => {
    const out = text(html(BundleCard, { bundle: starter() }));
    expect(out).toMatch(/5,090/);
    expect(out).not.toMatch(/4,590|save/i);
  });
});

describe("policies say the same thing everywhere", () => {
  const page = (c: ComponentType) => text(html(c, {}));
  const TIMES = [/1–2 working days/, /2–4/, /3–6/];

  it("gives one set of delivery times", () => {
    const standard = availableDeliveryMethods(DEFAULT_DELIVERY_SETTINGS).find((m) => m.id === "standard")!.description;
    for (const copy of [standard, page(ShippingPage), page(FaqPage), page(AboutPage)]) {
      for (const t of TIMES) expect(copy).toMatch(t);
    }
  });
  it("makes no separate delivery-time promise for express", () => {
    expect(availableDeliveryMethods(DEFAULT_DELIVERY_SETTINGS).find((m) => m.id === "express")!.description).not.toMatch(/\d/);
  });
  it("describes delivery as one flat charge", () => {
    expect(page(ShippingPage)).toMatch(/flat/i);
    expect(page(ShippingPage)).not.toMatch(/weight/i);
    expect(page(FaqPage)).not.toMatch(/charges depend on/i);
  });
  it("keeps the 14-day return period and the 7-day damage report", () => {
    for (const p of [page(ReturnsPage), page(FaqPage)]) {
      expect(p).toMatch(/within 14 days of delivery/);
      expect(p).toMatch(/within 7 days of delivery/);
    }
  });
  it("explains bank-transfer refunds for cash orders", () => {
    expect(page(ReturnsPage)).toMatch(/bank transfer/i);
    expect(page(ReturnsPage)).toMatch(/5–7 working days/);
  });
  it("does not promise card payment", () => {
    for (const p of [ReturnsPage, FaqPage, TermsPage, AboutPage, ShippingPage]) {
      expect(page(p)).not.toMatch(/credit|debit|card provider|payment provider/i);
    }
    expect(page(FaqPage)).toMatch(/cash on delivery/i);
    expect(page(TermsPage)).toMatch(/cash/i);
  });
});

describe("preview site", () => {
  const label = (preview: boolean) => renderToStaticMarkup(
    createElement(I18nProvider, { locale: "en", messages: messagesFor("en") } as ComponentProps<typeof I18nProvider>, createElement(PreviewLabel, { preview })),
  );

  it("is labelled, and only the preview is", () => {
    expect(text(label(true))).toBe("Preview — sample products and prices");
    expect(label(false)).toBe("");
  });
  it("shows shoppers no sample contact details, but keeps them for the admin screens", async () => {
    expect(await getStoreSettings()).toMatchObject({
      support_email: null, support_phone: null, whatsapp: null, address: null, instagram_url: null, facebook_url: null,
      flat_shipping_minor: demoSettings.flat_shipping_minor, store_name: "WriteSpace.lk",
    });
    expect(demoSettings.support_phone).toBeTruthy();
  });
  it("shows shoppers no sample reviews, but keeps them for staff moderation", async () => {
    expect(demoProductReviews("p1").length).toBeGreaterThan(0);
    expect(await getProductReviews("p1")).toEqual([]);
    expect((await getAdminReviews()).length).toBeGreaterThan(0);
  });
  it("shows the real contact details when a database is connected", async () => {
    setDatabase(true);
    db.settings = { support_email: "real@shop.test", support_phone: "011 000 0000", address: "1 Real Street" };
    expect(await getStoreSettings()).toMatchObject({ support_email: "real@shop.test", support_phone: "011 000 0000", address: "1 Real Street" });
  });
});
