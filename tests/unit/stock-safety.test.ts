// WS-004: product saving, CSV import and stock adjustments must not damage stock, prices or search text.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createFakeDb, type FakeCall, type Responder } from "./helpers/fake-db";

type RpcResult = { data: unknown; error: { message: string } | null };
const h = vi.hoisted(() => ({
  responder: null as unknown as Responder,
  calls: [] as FakeCall[],
  rpc: vi.fn(),
  notify: vi.fn(async () => 0),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({
  checkPerm: vi.fn(async () => ({ ok: true, ctx: { userId: "admin-1", role: "admin", permissions: [] } })),
}));
vi.mock("@/lib/stock-alerts/notify", () => ({ notifyBackInStock: h.notify }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => {
    const { db } = createFakeDb((c) => { h.calls.push(c); return h.responder(c); });
    return { ...db, rpc: h.rpc };
  },
}));

import { parsePrice, parseCount } from "@/lib/admin/number-input";
import { variantPayload, type VariantRow } from "@/lib/admin/product-form-values";
import { planCsv } from "@/lib/admin/csv-plan";
import { saveProduct } from "@/lib/admin/product-actions";
import { adjustInventory } from "@/lib/admin/inventory-actions";
import { importProductsCsv } from "@/lib/admin/csv-actions";

const of = (table: string, op?: FakeCall["op"]) => h.calls.filter((c) => c.table === table && (!op || c.op === op));
const rpcOk = (rows: unknown[]): RpcResult => ({ data: rows, error: null });

beforeEach(() => {
  vi.clearAllMocks();
  h.calls.length = 0;
  h.responder = () => ({ data: null });
  h.rpc.mockResolvedValue(rpcOk([]));
});

describe("number input", () => {
  it("reads plain prices as cents", () => {
    expect(parsePrice("1200")).toEqual({ ok: true, value: 120000 });
    expect(parsePrice(" 250.50 ")).toEqual({ ok: true, value: 25050 });
    expect(parsePrice("0")).toEqual({ ok: true, value: 0 });
  });
  it.each(["", "  ", "1,200", "-5", "abc", "1e3", "1.234", "99999999999"])("refuses the price %j", (v) => {
    expect(parsePrice(v).ok).toBe(false);
  });
  it.each(["", "1,200", "-1", "2.5", "ten", "99999999999"])("refuses the stock count %j", (v) => {
    expect(parseCount(v).ok).toBe(false);
  });
});

describe("product form values", () => {
  const row: VariantRow = { id: "v1", sku: "A", name: "", price: "100", compareAt: "", onHand: "10", loadedOnHand: 10, lowStock: "5", is_active: true };

  it("sends no stock change when the stock field was not edited", () => {
    expect(variantPayload(row)).toMatchObject({ ok: true, value: { stock_change: 0, price_minor: 10000 } });
  });
  it("sends the difference from the loaded number when stock was edited", () => {
    expect(variantPayload({ ...row, onHand: "15" })).toMatchObject({ value: { stock_change: 5 } });
  });
  it("refuses a blank price and names the SKU", () => {
    const r = variantPayload({ ...row, price: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/A.*price/i);
  });
  it("refuses a blank stock count instead of treating it as zero", () => {
    expect(variantPayload({ ...row, onHand: "" }).ok).toBe(false);
  });
  it("keeps a low-stock level of 0", () => {
    expect(variantPayload({ ...row, lowStock: "0" })).toMatchObject({ value: { low_stock_threshold: 0 } });
  });
});

describe("saveProduct", () => {
  const P = "11111111-1111-4111-8111-111111111111";
  const V = "22222222-2222-4222-8222-222222222222";
  const variant = { id: V, sku: "A", name: "", price_minor: 1000, compare_at_minor: null, stock_change: 0, low_stock_threshold: 5, is_active: true };
  const input = { id: P, name: "Pen", slug: "pen", description: "", brand: "", category_id: null, age_group: "all", status: "published", images: [], specs: {}, price_tiers: [], variants: [variant] };
  const fresh = { ...input, id: undefined, variants: [{ ...variant, id: undefined, stock_change: 7 }] };
  const saved: Responder = (c) =>
    c.table === "product_variants" && c.op !== "delete" ? { data: { id: c.op === "insert" ? "v-new" : V } }
      : c.table === "products" && c.op === "insert" ? { data: { id: "p-new" } } : { data: null };

  beforeEach(() => { h.responder = saved; });

  it("never writes an on-hand number directly", async () => {
    expect(await saveProduct(input)).toMatchObject({ ok: true });
    for (const c of of("inventory")) expect(c.payload).not.toHaveProperty("on_hand");
    expect(h.rpc).not.toHaveBeenCalled();
  });
  it("applies an edited stock number as a recorded change", async () => {
    await saveProduct({ ...input, variants: [{ ...variant, stock_change: -3 }] });
    expect(h.rpc).toHaveBeenCalledWith("adjust_stock", { items: [{ variant_id: V, change: -3 }], who: "admin-1", why: "Product page edit" });
  });
  it("keeps the search title and description when they are not sent", async () => {
    await saveProduct(input);
    const row = of("products", "update")[0].payload;
    expect(row).not.toHaveProperty("seo_title");
    expect(row).not.toHaveProperty("seo_description");
  });
  it("refuses a Rs 0 price until it is confirmed", async () => {
    const free = { ...input, variants: [{ ...variant, price_minor: 0 }] };
    expect(await saveProduct(free)).toMatchObject({ ok: false, needsZeroPriceConfirm: true });
    expect(h.calls).toHaveLength(0);
    expect(await saveProduct(free, { allowZeroPrice: true })).toMatchObject({ ok: true });
  });
  it("reports a variant error and removes no variant", async () => {
    h.responder = (c) => c.table === "product_variants" && c.op === "update" ? { error: { message: "duplicate key value violates unique constraint" } } : saved(c);
    const r = await saveProduct(input);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/A/);
    expect(of("product_variants", "delete")).toHaveLength(0);
  });
  it("reports a stock error from the database", async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: "Stock for A can't go below the 4 held for open orders" } });
    const r = await saveProduct({ ...input, variants: [{ ...variant, stock_change: -9 }] });
    expect(r).toMatchObject({ ok: false });
    expect(r.error).toMatch(/4 held for open orders/);
  });
  it("removes a half-created product so that saving again works", async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect((await saveProduct(fresh)).ok).toBe(false);
    expect(of("products", "delete")[0].filters).toEqual([["id", "p-new"]]);
  });
  it("sends back-in-stock emails only for stock that went up", async () => {
    h.rpc.mockResolvedValue(rpcOk([{ variant_id: "up", before: 0, after: 7 }, { variant_id: "down", before: 5, after: 1 }]));
    await saveProduct(fresh);
    expect(h.notify).toHaveBeenCalledWith(expect.anything(), ["up"], "admin-1");
  });
});

describe("adjustInventory", () => {
  it("applies a change with its reason through the shared step", async () => {
    h.rpc.mockResolvedValue(rpcOk([{ variant_id: "v1", before: 4, after: 9 }]));
    expect(await adjustInventory("v1", 5, " New delivery ")).toEqual({ ok: true, onHand: 9 });
    expect(h.rpc).toHaveBeenCalledWith("adjust_stock", { items: [{ variant_id: "v1", change: 5 }], who: "admin-1", why: "New delivery" });
    expect(of("inventory")).toHaveLength(0);
    expect(of("audit_logs", "insert")[0].payload).toMatchObject({ before: { on_hand: 4 }, after: { on_hand: 9, reason: "New delivery" } });
    expect(h.notify).toHaveBeenCalledWith(expect.anything(), ["v1"], "admin-1");
  });
  it("needs a reason", async () => {
    expect((await adjustInventory("v1", 5, "  ")).ok).toBe(false);
    expect(h.rpc).not.toHaveBeenCalled();
  });
  it.each([0, 1.5, NaN])("refuses a change of %s", async (n) => {
    expect((await adjustInventory("v1", n, "Count")).ok).toBe(false);
    expect(h.rpc).not.toHaveBeenCalled();
  });
  it("writes no activity entry when the change is refused", async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: "held" } });
    expect(await adjustInventory("v1", -5, "Count")).toEqual({ ok: false, error: "held" });
    expect(of("audit_logs")).toHaveLength(0);
  });
});

describe("planCsv", () => {
  it("treats blank cells as no change", () => {
    const { rows, issues } = planCsv("slug,sku,name,price,stock,status\npen,P1,,,,");
    expect(issues).toEqual([]);
    expect(rows).toEqual([{ row: 2, slug: "pen", sku: "P1", product: {}, variant: {}, stock: undefined }]);
  });
  it("lists bad cells by row and keeps the good ones", () => {
    const { rows, issues } = planCsv('slug,sku,price,stock,status\npen,P1,"1,200",5,\npen,P2,-4,ten,live\npen,P3,90,,draft');
    expect(rows.map((r) => [r.variant.price_minor, r.stock])).toEqual([[undefined, 5], [undefined, undefined], [9000, undefined]]);
    expect(issues.map((i) => [i.row, i.field])).toEqual([[2, "price"], [3, "price"], [3, "stock"], [3, "status"]]);
  });
  it("lists rows without a slug or SKU, and a repeated SKU", () => {
    const { rows, issues } = planCsv("slug,sku\n,X\npen,\npen,P1\npen,P1");
    expect(rows).toHaveLength(1);
    expect(issues.map((i) => i.row)).toEqual([2, 3, 5]);
  });
  it("counts file rows correctly past blank lines and quoted line breaks", () => {
    const { rows } = planCsv('slug,sku,name\n\n"aa",A1,"Two\nlines"\nbb,B1,B');
    expect(rows.map((r) => r.row)).toEqual([3, 5]);
    expect(rows[0].product.name).toBe("Two\nlines");
  });
  it("reads a file saved by Excel (byte-order mark)", () => {
    expect(planCsv("\ufeffslug,sku\npen,P1").rows).toHaveLength(1);
  });
  it("refuses a file without the slug and sku columns", () => {
    expect(planCsv("name,price\nPen,5").error).toMatch(/slug.*sku/i);
  });
});

describe("importProductsCsv", () => {
  // One existing product "pen" (p1) with variant P1 (v1, 3 held); product "book" (p2) owns B1.
  const shop: Responder = (c) => {
    if (c.table === "products" && c.op === "select") return { data: [{ id: "p1", slug: "pen" }, { id: "p2", slug: "book" }] };
    if (c.table === "product_variants" && c.op === "select")
      return { data: [
        { id: "v1", sku: "P1", product_id: "p1", inventory: { on_hand: 10, reserved: 3 } },
        { id: "b1", sku: "B1", product_id: "p2", inventory: { on_hand: 1, reserved: 0 } },
      ] };
    if (c.op === "insert") return { data: { id: c.table === "products" ? "p-new" : "v-new" } };
    return { data: null };
  };
  const writes = () => h.calls.filter((c) => c.op !== "select");
  beforeEach(() => { h.responder = shop; });

  it("changes nothing for a row of blank cells", async () => {
    await importProductsCsv("slug,sku,name,brand,price,compare_at,stock,status\npen,P1,,,,,,");
    expect(h.rpc).not.toHaveBeenCalled();
    expect(writes().filter((c) => c.table !== "audit_logs")).toEqual([]);
  });
  it("saves only the valid cells and lists the rest", async () => {
    const r = await importProductsCsv('slug,sku,price,stock\npen,P1,"1,200",8');
    expect(of("product_variants", "update")).toHaveLength(0);
    expect(h.rpc).toHaveBeenCalledWith("adjust_stock", { items: [{ variant_id: "v1", set_to: 8 }], who: "admin-1", why: "CSV import" });
    expect(r).toMatchObject({ ok: true, created: 0, updated: 1 });
    expect(r.issues.map((i) => i.row)).toEqual([2]);
  });
  it("writes nothing when only checking", async () => {
    const r = await importProductsCsv("slug,sku,price,stock\npen,P1,5,8\nnew,N1,5,2", { check: true });
    expect(r).toMatchObject({ ok: true, created: 1, updated: 1 });
    expect(writes()).toEqual([]);
    expect(h.rpc).not.toHaveBeenCalled();
  });
  it("saves a Rs 0 price only after confirmation", async () => {
    const csv = "slug,sku,price\npen,P1,0";
    const first = await importProductsCsv(csv);
    expect(first.zeroPrices).toEqual([2]);
    expect(of("product_variants", "update")).toHaveLength(0);
    await importProductsCsv(csv, { allowZeroPrice: true });
    expect(of("product_variants", "update")[0].payload).toEqual({ price_minor: 0 });
  });
  it("refuses a new SKU without a price", async () => {
    const r = await importProductsCsv("slug,sku,price\nnew,N1,");
    expect(r).toMatchObject({ created: 0, updated: 0 });
    expect(r.issues[0]).toMatchObject({ row: 2, field: "price" });
    expect(of("products", "insert")).toHaveLength(0);
  });
  it("refuses a SKU that belongs to another product", async () => {
    const r = await importProductsCsv("slug,sku,price\npen,B1,5");
    expect(r.issues[0]).toMatchObject({ row: 2, field: "sku" });
    expect(writes().filter((c) => c.table !== "audit_logs")).toEqual([]);
  });
  it("shows a stock count below the held units during the check", async () => {
    const r = await importProductsCsv("slug,sku,stock\npen,P1,2", { check: true });
    expect(r.issues[0]).toMatchObject({ row: 2, field: "stock" });
    expect(r.issues[0].message).toMatch(/3 held/);
  });
  it("does not count a row whose save failed, and lists it", async () => {
    h.responder = (c) => c.table === "product_variants" && c.op === "update" ? { error: { message: "nope" } } : shop(c);
    const r = await importProductsCsv("slug,sku,price\npen,P1,5");
    expect(r).toMatchObject({ created: 0, updated: 0 });
    expect(r.issues[0]).toMatchObject({ row: 2 });
  });
  it("keeps an edit on a product's first row when later rows repeat the old value", async () => {
    const r = await importProductsCsv("slug,sku,name,price\npen,P1,New name,5\npen,P2,Old name,6");
    expect(of("products", "update").map((c) => c.payload)).toEqual([{ name: "New name" }]);
    expect(r.issues).toEqual([expect.objectContaining({ row: 3, field: "name" })]);
  });
  it("stops if the current products cannot be read", async () => {
    h.responder = (c) => c.op === "select" ? { error: { message: "offline" } } : shop(c);
    expect(await importProductsCsv("slug,sku,price\npen,P1,5")).toMatchObject({ ok: false, error: "offline" });
    expect(writes()).toEqual([]);
  });
});
