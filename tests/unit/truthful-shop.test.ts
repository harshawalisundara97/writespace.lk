// WS-003: what shoppers see must be true — photos, pack prices, promises, preview mode.
import { Children, createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

import { ProductGallery } from "@/components/store/product-gallery";
import { PreviewBanner } from "@/components/store/preview-banner";
import HomePage from "@/app/page";
import { DealsOfTheDay } from "@/components/store/deals-countdown";
import { BundleCard } from "@/components/store/bundle-card";
import { bundlePricing, itemUnitMinor } from "@/lib/catalog/bundles";
import { renderQuoteReceived } from "@/lib/email/quote";
import * as catalog from "@/lib/catalog/queries";
import { availableDeliveryMethods, deliveryMethod } from "@/lib/checkout/delivery";
import { demoBundles, demoProductReviews, demoProducts, demoSettings } from "@/lib/demo/data";
import { toStageProduct } from "@/lib/play/stage";
import { isLive } from "@/lib/pricing/promotions-engine";
import type { Promotion } from "@/lib/types";
import { formatMoney } from "@/lib/pricing/money";
import { getProductReviews } from "@/lib/reviews/queries";
import { DELIVERY_TIMES, DELIVERY_TIMES_SUMMARY } from "@/lib/store-policy";

const demoMode = () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
};
const databaseMode = () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
};
beforeEach(demoMode);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("missing photos", () => {
  const photo = { url: "/images/gel-pens.jpg", alt: "Gel pens" };

  it("never points at a random photo site", () => {
    const root = join(process.cwd(), "src");
    const files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => /\.(ts|tsx|css)$/.test(f));
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => /picsum|loremflickr|placehold\.|source\.unsplash/.test(readFileSync(join(root, f), "utf8")))).toEqual([]);
  });

  it("shows the neutral tile in the gallery, and the real photo when there is one", () => {
    const none = renderToStaticMarkup(createElement(ProductGallery, { images: [], name: "Pen" }));
    expect(none).toContain("Photo coming soon");
    expect(none).not.toContain("url(");
    const real = renderToStaticMarkup(createElement(ProductGallery, { images: [photo], name: "Pen" }));
    expect(real).toContain(photo.url);
    expect(real).not.toContain("Photo coming soon");
  });

  it("passes no photo to the play stage instead of inventing one", () => {
    expect(toStageProduct({ ...demoProducts[0], images: [] })?.imageUrl).toBeNull();
    expect(toStageProduct({ ...demoProducts[0], images: [photo] })?.imageUrl).toBe(photo.url);
  });
});

describe("pack prices", () => {
  it("total the items and ignore the uncharged pack price", () => {
    const pack = demoBundles().find((b) => b.slug === "grade-1-3-starter-pack")!;
    expect(pack.bundle_price_minor).toBe(459000);
    expect(bundlePricing(pack).itemsTotalMinor).toBe(2 * 62000 + 85000 + 2 * 150000);
    const card = renderToStaticMarkup(createElement(BundleCard, { bundle: pack }));
    expect(card).toContain(formatMoney(509000, "LKR"));
    expect(card).not.toContain(formatMoney(459000, "LKR"));
    expect(card).not.toMatch(/save|line-through/i);
  });

  it("use the bulk price the cart charges for larger quantities", () => {
    const pack = demoBundles()[0];
    const notebook = pack.items.find((i) => i.product.id === "p3")!; // 5+ → 5% off
    const five = { ...notebook, quantity: 5 };
    expect(itemUnitMinor(five)).toBe(142500);
    expect(bundlePricing({ ...pack, items: [five] }).itemsTotalMinor).toBe(5 * 142500);
  });
});

describe("delivery times", () => {
  it("are the same at checkout as on the policy pages", () => {
    expect(DELIVERY_TIMES.map((t) => t.days)).toEqual(["1–2", "2–4", "3–6"]);
    expect(DELIVERY_TIMES_SUMMARY).toBe("Colombo & suburbs 1–2 working days, other major towns 2–4, remote areas 3–6");
    expect(deliveryMethod("standard").description).toBe(DELIVERY_TIMES_SUMMARY);
  });
});

describe("other promises (decided 2026-12-23)", () => {
  const src = (f: string) => readFileSync(join(process.cwd(), "src", f), "utf8").replace(/\s+/g, " ");

  it("does not offer express delivery on the preview site", async () => {
    expect(availableDeliveryMethods(await catalog.getStoreSettings()).map((m) => m.id)).toEqual(["standard", "pickup"]);
  });

  it("says quote replies usually take one working day, never a guarantee", () => {
    const { html } = renderQuoteReceived({ quoteNumber: "Q1", contactName: "Test Person", items: [], listSubtotalMinor: 0, currency: "LKR" } as unknown as Parameters<typeof renderQuoteReceived>[0]);
    for (const text of [html.replace(/\s+/g, " "), src("app/quote/page.tsx"), src("components/store/quote-request.tsx"), src("app/contact/page.tsx"), src("components/store/contact-form.tsx")]) {
      expect(text).toContain("usually within one working day");
      expect(text).not.toMatch(/(?<!usually )within one working day/);
    }
  });

  it("counts the damage-report limit from delivery", () => {
    expect(src("app/shipping/page.tsx")).toContain("7 days of delivery");
    expect(src("app/shipping/page.tsx")).not.toContain("days of dispatch");
  });
});

describe("deals of the day", () => {
  const html = (endsAt: string) => renderToStaticMarkup(createElement(DealsOfTheDay, { endsAt } as Parameters<typeof DealsOfTheDay>[0], "the products"));
  const inHours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

  it("shows heading, timer and products only while there is time left", () => {
    expect(html(inHours(2))).toMatch(/Deals of the day.*Limited-time prices.*tabular-nums.*the products/);
    expect(html(inHours(-1))).toBe("");
  });

  // Finds the section in the home page's own output, without rendering its children.
  const dealsOnHomePage = async (promo: Partial<Promotion>, products = demoProducts.slice(0, 2)) => {
    const live = { name: "Deal of the Day -15%", is_active: true, starts_at: inHours(-1), ends_at: inHours(1) };
    vi.spyOn(catalog, "getActivePromotions").mockResolvedValue([{ ...live, ...promo } as Promotion]);
    vi.spyOn(catalog, "getCollectionProducts").mockImplementation(async (slug) => (slug === "deals-of-the-day" ? products : []));
    const page = (await HomePage()) as ReactElement<{ children: ReactNode }>;
    return Children.toArray(page.props.children).some((c) => isValidElement(c) && c.type === DealsOfTheDay);
  };

  it("is on the home page while a timed promotion is running", async () => {
    expect(await dealsOnHomePage({})).toBe(true);
  });

  it.each([
    ["no matching promotion", { name: "Welcome 10%" }],
    ["promotion switched off", { is_active: false }],
    ["promotion not started", { starts_at: inHours(0.5) }],
    ["promotion ended", { ends_at: inHours(-0.5) }],
    ["promotion has no end time", { ends_at: null }],
  ])("is left off the home page, products included: %s", async (_why, promo) => {
    expect(await dealsOnHomePage(promo)).toBe(false);
  });

  it("is left off the home page when there are no deal products", async () => {
    expect(await dealsOnHomePage({}, [])).toBe(false);
  });

  it("treats a promotion as running only when it is on, started and not ended", () => {
    const p = { is_active: true, starts_at: inHours(-1), ends_at: inHours(1) } as Promotion;
    const now = new Date();
    expect(isLive(p, now)).toBe(true);
    expect(isLive({ ...p, is_active: false }, now)).toBe(false);
    expect(isLive({ ...p, starts_at: inHours(0.5) }, now)).toBe(false);
    expect(isLive({ ...p, ends_at: inHours(-0.5) }, now)).toBe(false);
  });
});

describe("preview mode", () => {
  it("labels the shop only while it runs on sample data", () => {
    expect(renderToStaticMarkup(createElement(PreviewBanner))).toContain("Preview — sample products and prices");
    databaseMode();
    expect(renderToStaticMarkup(createElement(PreviewBanner))).toBe("");
  });

  it("hides sample reviews from shoppers but keeps them for the staff screens", async () => {
    expect(await getProductReviews("p1")).toEqual([]);
    expect(demoProductReviews("p1").length).toBeGreaterThan(0);
  });

  it("gives shoppers no made-up contact details", async () => {
    const s = await catalog.getStoreSettings();
    expect([s.support_email, s.support_phone, s.whatsapp, s.address, s.instagram_url, s.facebook_url]).toEqual(Array(6).fill(null));
    expect(s.flat_shipping_minor).toBe(demoSettings.flat_shipping_minor);
  });
});
