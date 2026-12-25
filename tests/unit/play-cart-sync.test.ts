import { describe, expect, it } from "vitest";
import { addItem, basketCount, basketSubtotalMinor, fromCart, type Basket } from "@/lib/play/basket";
import { createCartSync } from "@/lib/play/cart-sync";
import type { CartLine } from "@/lib/types";

const cartLine = (id: string, quantity: number, unit = 1000): CartLine => ({
  variant_id: id, product_id: `p-${id}`, product_name: `Item ${id}`, product_slug: id, variant_name: null,
  sku: id, image: null, unit_price_minor: unit, compare_at_minor: null, quantity, available: 10,
});
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("fromCart", () => {
  it("opens the bag with what is already in the cart", () => {
    const b = fromCart([cartLine("a", 2), cartLine("b", 1, 500)]);
    expect(basketCount(b)).toBe(3);
    expect(basketSubtotalMinor(b)).toBe(2500);
  });

  it("keeps the on-screen order and drops lines the cart no longer has", () => {
    const shown = fromCart([cartLine("a", 1), cartLine("b", 1), cartLine("c", 1)]);
    expect(Object.keys(fromCart([cartLine("d", 1), cartLine("c", 1), cartLine("a", 1)], shown))).toEqual(["a", "c", "d"]);
  });
});

describe("createCartSync", () => {
  function setup(stock = 10) {
    let cart = 0;
    let shown: Basket = {};
    let reads = 0;
    const order: string[] = [];
    const sync = createCartSync(
      async () => { reads++; await tick(); return cart ? [cartLine("a", cart)] : []; },
      (lines) => { shown = fromCart(lines, shown); },
    );
    const add = (name: string) => {
      shown = addItem(shown, { variantId: "a", productId: "p-a", slug: "a", name: "Item a", variantName: null, unitPriceMinor: 1000, currency: "LKR", imageUrl: null, available: null });
      return sync.push(async () => {
        const before = cart;
        await tick();
        if (before < stock) cart = before + 1; // read, then write, like the real action
        order.push(name);
      });
    };
    return { sync, add, order, cart: () => cart, shown: () => basketCount(shown), reads: () => reads };
  }

  it("sends quick changes one at a time, so none is lost", async () => {
    const t = setup();
    await Promise.all([t.add("1"), t.add("2"), t.add("3")]);
    expect(t.order).toEqual(["1", "2", "3"]);
    expect(t.cart()).toBe(3);
    expect(t.shown()).toBe(3);
  });

  it("puts the bag right when the cart refuses an item", async () => {
    const t = setup(1);
    await Promise.all([t.add("1"), t.add("2")]);
    expect(t.shown()).toBe(1);
  });

  it("carries on after a failed change", async () => {
    const t = setup();
    await Promise.all([t.sync.push(async () => { throw new Error("offline"); }), t.add("1")]);
    expect(t.cart()).toBe(1);
    expect(t.shown()).toBe(1);
  });

  it("does not refresh while changes are still going out", async () => {
    const t = setup();
    const sent = t.add("1");
    await t.sync.pull();
    expect(t.reads()).toBe(0);
    await sent;
    expect(t.reads()).toBe(1);
  });
});
