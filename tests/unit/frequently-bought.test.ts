import { describe, expect, it } from "vitest";
import {
  FBT_MIN_COUNT, coPurchaseCounts, defaultVariant, pickCompanions, type Basket,
} from "@/lib/catalog/frequently-bought";
import { demoOrderBaskets, demoProducts } from "@/lib/demo/data";
import type { ProductWithVariants } from "@/lib/types";

const prod = (id: string, stocks: number[], opts: { active?: boolean[]; reserved?: number[] } = {}) =>
  ({
    id, name: id, slug: id, category_id: "c", product_variants: stocks.map((s, i) => ({
      id: `${id}-v${i}`, product_id: id, sku: `${id}${i}`, name: `V${i}`, options: {}, price_minor: 1000,
      compare_at_minor: null, currency: "LKR", position: i, is_active: opts.active?.[i] ?? true,
      inventory: { variant_id: `${id}-v${i}`, on_hand: s, reserved: opts.reserved?.[i] ?? 0, low_stock_threshold: 5 },
    })),
  }) as unknown as ProductWithVariants;

describe("coPurchaseCounts", () => {
  const b = (n: number, status: string, ids: string[]): Basket[] => Array.from({ length: n }, () => ({ status, productIds: ids }));

  it("counts distinct paid/delivered orders and applies the threshold", () => {
    const baskets = [...b(3, "delivered", ["a", "b"]), ...b(2, "paid", ["a", "c"]), ...b(1, "shipped", ["a", "c"])];
    expect(coPurchaseCounts(baskets, "a")).toEqual([{ productId: "b", count: 3 }, { productId: "c", count: 3 }]);
    expect(coPurchaseCounts(baskets, "a", 4)).toEqual([]);
  });

  it("ignores unpaid/cancelled/refunded orders", () => {
    const baskets = [...b(5, "cancelled", ["a", "b"]), ...b(5, "pending_payment", ["a", "b"]), ...b(5, "refunded", ["a", "b"])];
    expect(coPurchaseCounts(baskets, "a", 1)).toEqual([]);
  });

  it("counts an order once even if a product repeats in it, and never pairs a product with itself", () => {
    const baskets = b(3, "paid", ["a", "a", "b", "b"]);
    expect(coPurchaseCounts(baskets, "a")).toEqual([{ productId: "b", count: 3 }]);
  });

  it("ranks by count then id", () => {
    const baskets = [...b(4, "paid", ["a", "z"]), ...b(3, "paid", ["a", "m"]), ...b(3, "paid", ["a", "d"])];
    expect(coPurchaseCounts(baskets, "a").map((c) => c.productId)).toEqual(["z", "d", "m"]);
  });

  it("demo fixtures: threshold 3 keeps real pairs, drops 2-order and cancelled pairs", () => {
    expect(FBT_MIN_COUNT).toBe(3);
    expect(coPurchaseCounts(demoOrderBaskets, "p1")).toEqual([{ productId: "p5", count: 4 }, { productId: "p3", count: 3 }]);
    expect(coPurchaseCounts(demoOrderBaskets, "p3").map((c) => c.productId)).toEqual(["p1", "p2", "p6"]);
    expect(coPurchaseCounts(demoOrderBaskets, "p4")).toEqual([]);
  });
});

describe("defaultVariant", () => {
  it("returns the first active variant with stock (after reservations)", () => {
    expect(defaultVariant(prod("x", [0, 5]))?.id).toBe("x-v1");
    expect(defaultVariant(prod("x", [5, 5], { active: [false, true] }))?.id).toBe("x-v1");
    expect(defaultVariant(prod("x", [3, 2], { reserved: [3, 0] }))?.id).toBe("x-v1");
    expect(defaultVariant(prod("x", [0, 0]))).toBeNull();
  });
});

describe("pickCompanions", () => {
  const a = prod("a", [5]), b = prod("b", [5]), c = prod("c", [0]), d = prod("d", [5]), e = prod("e", [5]);

  it("uses co-purchases when any are in stock, hiding sold-out ones", () => {
    expect(pickCompanions("a", [c, b], [d])).toEqual({ source: "together", products: [b] });
  });

  it("falls back to related when no co-purchase is in stock", () => {
    expect(pickCompanions("a", [c], [a, d, c, e])).toEqual({ source: "related", products: [d, e] });
    expect(pickCompanions("a", [], [])).toEqual({ source: "related", products: [] });
  });

  it("caps at max and de-duplicates", () => {
    const r = pickCompanions("a", [b, b, d, e, prod("f", [1])], [], 3);
    expect(r.products.map((p) => p.id)).toEqual(["b", "d", "e"]);
  });

  it("demo: every demo product id exists for the fixture baskets", () => {
    const ids = new Set(demoProducts.map((p) => p.id));
    expect(demoOrderBaskets.every((bk) => bk.productIds.every((id) => ids.has(id)))).toBe(true);
  });
});
