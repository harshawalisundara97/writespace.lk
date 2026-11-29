// RCAT-01: the demo-catalogue switch and the integrity of every registered demo catalogue.
import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { DEMO_CATALOG_NAMES, demoCatalogName, getDemoCatalog } from "@/lib/demo/catalog";
import { demoCategories, demoCollections } from "@/lib/demo/data";

describe("demoCatalogName", () => {
  it("defaults to sample when unset, blank or unknown", () => {
    expect(demoCatalogName(undefined)).toBe("sample");
    expect(demoCatalogName("")).toBe("sample");
    expect(demoCatalogName("nope")).toBe("sample");
  });
  it("accepts a registered name, case-insensitively", () => {
    expect(demoCatalogName(" Sample ")).toBe("sample");
  });
});

for (const name of DEMO_CATALOG_NAMES) {
  describe(`demo catalogue "${name}" integrity`, () => {
    const c = getDemoCatalog(name);
    const productIds = new Set(c.products.map((p) => p.id));
    const variantIds = new Set(c.products.flatMap((p) => p.product_variants.map((v) => v.id)));
    const categoryIds = new Set(demoCategories.map((x) => x.id));

    it("has unique product ids, slugs and SKUs", () => {
      expect(productIds.size).toBe(c.products.length);
      expect(new Set(c.products.map((p) => p.slug)).size).toBe(c.products.length);
      const skus = c.products.flatMap((p) => p.product_variants.map((v) => v.sku));
      expect(new Set(skus).size).toBe(skus.length);
    });

    it("uses known categories and integer prices", () => {
      for (const p of c.products) {
        expect(categoryIds.has(p.category_id ?? "")).toBe(true);
        expect(p.product_variants.length).toBeGreaterThan(0);
        for (const v of p.product_variants) {
          expect(Number.isInteger(v.price_minor) && v.price_minor > 0).toBe(true);
          expect(v.product_id).toBe(p.id);
        }
      }
    });

    it("only references images that exist under public/", () => {
      const urls = [
        ...c.products.flatMap((p) => p.images.map((i) => i.url)),
        ...c.banners.map((b) => b.image_url).filter((u): u is string => !!u),
        ...Object.values(c.reviewPhotos).flat(),
      ].filter((u) => u.startsWith("/"));
      for (const u of urls) expect(existsSync(join(process.cwd(), "public", u)), u).toBe(true);
    });

    it("resolves every product and variant reference", () => {
      for (const slug of Object.keys(c.collectionMembers)) expect(demoCollections.some((k) => k.slug === slug)).toBe(true);
      for (const ids of Object.values(c.collectionMembers)) for (const id of ids) expect(productIds.has(id)).toBe(true);
      for (const b of c.bundleDefs) for (const it of b.items) {
        expect(productIds.has(it.productId)).toBe(true);
        if (it.variantId) expect(variantIds.has(it.variantId)).toBe(true);
      }
      for (const list of c.bookLists()) for (const it of list.items) {
        if (it.product_id) expect(productIds.has(it.product_id)).toBe(true);
        if (it.variant_id) expect(variantIds.has(it.variant_id)).toBe(true);
      }
      for (const pid of Object.keys(c.reviews)) expect(productIds.has(pid)).toBe(true);
      for (const o of c.orders) for (const it of o.items) expect(variantIds.has(it.variant_id)).toBe(true);
      for (const b of c.orderBaskets) for (const pid of b.productIds) expect(productIds.has(pid)).toBe(true);
      const orderIds = new Set(c.orders.map((o) => o.id));
      for (const r of c.refunds) expect(orderIds.has(r.order_id)).toBe(true);
    });

    it("keeps order totals consistent with their lines", () => {
      for (const o of c.orders) {
        expect(o.items.reduce((s, i) => s + i.line_total_minor, 0)).toBe(o.subtotal_minor);
        for (const i of o.items) expect(i.unit_price_minor * i.quantity).toBe(i.line_total_minor);
        expect(o.subtotal_minor - o.discount_minor + o.shipping_minor + o.tax_minor).toBe(o.total_minor);
      }
    });
  });
}
