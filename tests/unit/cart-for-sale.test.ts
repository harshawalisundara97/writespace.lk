import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb, type FakeCall } from "./helpers/fake-db";

// The cart uses the server key, which sees drafts too, so it must check for itself what is on sale.
type Variant = { is_active: boolean; product: { status: string } | null; inventory: { on_hand: number; reserved: number } | null };
let variants: Record<string, Variant>;
let calls: FakeCall[];

const fake = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/lib/env", () => ({ hasSupabase: () => true }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => fake.db }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {} }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import { addManyToCart, addToCart } from "@/lib/cart/actions";

const stock = { on_hand: 10, reserved: 2 };
beforeEach(() => {
  variants = {
    good: { is_active: true, product: { status: "published" }, inventory: stock },
    draft: { is_active: true, product: { status: "draft" }, inventory: stock },
    off: { is_active: false, product: { status: "published" }, inventory: stock },
  };
  const f = createFakeDb((c) => {
    const id = c.filters.find(([k]) => k === "id" || k === "variant_id")?.[1] as string;
    if (c.table === "carts" && c.op === "insert") return { data: { id: "cart-1" } };
    if (c.table === "product_variants") return { data: variants[id] ?? null };
    if (c.table === "inventory") return { data: variants[id]?.inventory ?? null };
    return { data: null };
  });
  fake.db = f.db;
  calls = f.calls;
});
const added = () => calls.filter((c) => c.table === "cart_items" && c.op === "insert").map((c) => (c.payload as { variant_id: string }).variant_id);

describe("only products on sale can go in the cart", () => {
  it("adds a published, active product", async () => {
    expect((await addToCart("good", 8)).ok).toBe(true);
    expect(added()).toEqual(["good"]);
  });

  it.each(["draft", "off", "missing"])("refuses %s, and makes no cart for it", async (id) => {
    const res = await addToCart(id, 1);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/not available/i);
    expect(calls.some((c) => c.op === "insert")).toBe(false);
  });

  it("still refuses more than the free stock", async () => {
    expect(await addToCart("good", 9)).toEqual({ ok: false, error: "Not enough stock" });
  });

  it("adding several skips the ones not on sale", async () => {
    const res = await addManyToCart([{ variantId: "draft", quantity: 1 }, { variantId: "good", quantity: 1 }, { variantId: "off", quantity: 1 }]);
    expect(res).toMatchObject({ ok: true, added: 1, skipped: 2 });
    expect(added()).toEqual(["good"]);
  });

  it("adding several says why when nothing is on sale", async () => {
    const res = await addManyToCart([{ variantId: "draft", quantity: 1 }]);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/not available/i);
  });
});
