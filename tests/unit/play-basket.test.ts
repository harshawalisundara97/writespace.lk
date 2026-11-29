import { describe, it, expect } from "vitest";
import {
  addItem, basketCount, basketLines, basketSubtotalMinor,
  isEmpty, removeItem, setQuantity, type Basket, type BasketItem,
} from "@/lib/play/basket";
import { formatMoney } from "@/lib/pricing/money";

function item(id: string, price: number, available: number | null = 10): Omit<BasketItem, "quantity"> {
  return {
    variantId: id, productId: `p-${id}`, slug: `s-${id}`, name: `Item ${id}`,
    variantName: null, unitPriceMinor: price, currency: "LKR", imageUrl: null, available,
  };
}

describe("play basket model", () => {
  it("starts empty", () => {
    const b: Basket = {};
    expect(isEmpty(b)).toBe(true);
    expect(basketCount(b)).toBe(0);
    expect(basketSubtotalMinor(b)).toBe(0);
  });

  it("adds and merges lines, preserving insertion order", () => {
    let b: Basket = {};
    b = addItem(b, item("a", 15000));
    b = addItem(b, item("b", 20000), 2);
    b = addItem(b, item("a", 15000)); // merge into existing a
    expect(basketCount(b)).toBe(4);
    expect(basketSubtotalMinor(b)).toBe(15000 * 2 + 20000 * 2); // 70000
    expect(basketLines(b).map((l) => l.variantId)).toEqual(["a", "b"]);
    expect(b.a.quantity).toBe(2);
  });

  it("does not mutate the input basket", () => {
    const b: Basket = {};
    const b2 = addItem(b, item("a", 100));
    expect(b).toEqual({});
    expect(b2).not.toBe(b);
  });

  it("clamps quantity to availability", () => {
    let b: Basket = {};
    b = addItem(b, item("a", 100, 3), 5); // capped at 3
    expect(b.a.quantity).toBe(3);
    b = setQuantity(b, "a", 99);
    expect(b.a.quantity).toBe(3);
  });

  it("treats null availability as unbounded", () => {
    let b: Basket = {};
    b = addItem(b, item("a", 100, null), 50);
    expect(b.a.quantity).toBe(50);
  });

  it("setQuantity to 0 or below removes the line", () => {
    let b: Basket = addItem({}, item("a", 100), 2);
    b = setQuantity(b, "a", 0);
    expect(isEmpty(b)).toBe(true);
    // setting on a missing line is a no-op
    expect(setQuantity(b, "ghost", 3)).toBe(b);
  });

  it("removeItem drops exactly one line", () => {
    let b: Basket = {};
    b = addItem(b, item("a", 100));
    b = addItem(b, item("b", 200));
    b = removeItem(b, "a");
    expect(Object.keys(b)).toEqual(["b"]);
    expect(removeItem(b, "ghost")).toBe(b); // no-op returns same ref
  });

  it("subtotal matches a formatted display total", () => {
    let b: Basket = {};
    b = addItem(b, item("a", 15000), 2); // LKR 150.00 x2
    b = addItem(b, item("b", 7550), 1);  // LKR 75.50
    expect(basketSubtotalMinor(b)).toBe(37550);
    expect(formatMoney(basketSubtotalMinor(b), "LKR")).toBe(formatMoney(37550, "LKR"));
  });
});
