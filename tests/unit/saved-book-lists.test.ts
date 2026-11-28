import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { bookListSchema, normalizeBookListItems } from "@/lib/validation/book-list";
import { defaultAcademicYear, draftsFromMatches, linesFromSavedItems, matchedCount, pickerGrades, pickerSchools } from "@/lib/booklist/saved";
import { loadSavedBookList, matchBookList } from "@/lib/booklist/actions";
import { getPublishedBookList, getPublishedBookListOptions } from "@/lib/booklist/queries";
import { getAdminBookLists } from "@/lib/admin/book-list-queries";

const P = "11111111-1111-4111-8111-111111111111";
const V = "22222222-2222-4222-8222-222222222222";
const base = { school: "  Sample   School ", grade: "Grade 3", academic_year: 2027, items: [{ label: " CR  books ", product_id: P, variant_id: V, quantity: 4 }] };

describe("bookListSchema", () => {
  it("accepts a list, squashes whitespace and defaults to draft", () => {
    const r = bookListSchema.parse(base);
    expect(r.school).toBe("Sample School");
    expect(r.items[0].label).toBe("CR books");
    expect(r.status).toBe("draft");
  });
  it("allows unmatched (label-only) lines", () => {
    expect(bookListSchema.safeParse({ ...base, items: [{ label: "Geometry box", product_id: null, quantity: 1 }] }).success).toBe(true);
  });
  it("rejects bad input", () => {
    expect(bookListSchema.safeParse({ ...base, school: " x " }).success).toBe(false);
    expect(bookListSchema.safeParse({ ...base, grade: "  " }).success).toBe(false);
    expect(bookListSchema.safeParse({ ...base, academic_year: 1999 }).success).toBe(false);
    expect(bookListSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(bookListSchema.safeParse({ ...base, items: [{ label: "   ", quantity: 1 }] }).success).toBe(false);
    expect(bookListSchema.safeParse({ ...base, items: [{ label: "Pens", quantity: 100 }] }).success).toBe(false);
    expect(bookListSchema.safeParse({ ...base, items: [{ label: "Pens", product_id: "p1", quantity: 1 }] }).success).toBe(false);
    const tooMany = Array.from({ length: 101 }, () => ({ label: "Pens", quantity: 1 }));
    expect(bookListSchema.safeParse({ ...base, items: tooMany }).success).toBe(false);
  });
});

describe("normalizeBookListItems", () => {
  it("keeps duplicate products, drops a variant without a product, numbers positions", () => {
    expect(normalizeBookListItems([
      { label: "CR books 80pg", product_id: P, variant_id: V, quantity: 2 },
      { label: "CR books 120pg", product_id: P, quantity: 1 },
      { label: "Geometry box", product_id: null, variant_id: V, quantity: 1 },
    ])).toEqual([
      { label: "CR books 80pg", product_id: P, variant_id: V, quantity: 2, position: 0 },
      { label: "CR books 120pg", product_id: P, variant_id: null, quantity: 1, position: 1 },
      { label: "Geometry box", product_id: null, variant_id: null, quantity: 1, position: 2 },
    ]);
  });
});

describe("draftsFromMatches", () => {
  const variant = (id: string, available: number) => ({ id, name: id, priceMinor: 100, currency: "LKR", available });
  const product = (variants: ReturnType<typeof variant>[]) => ({ id: "p1", name: "Pens", slug: "pens", brand: null, image: null, variants });
  it("preselects the first in-stock variant of the best match", () => {
    const rows = draftsFromMatches([{ name: "Gel pens", quantity: 2, best: { score: 0.9, product: product([variant("v0", 0), variant("v1", 5)]) } }]);
    expect(rows).toEqual([{ label: "Gel pens", product_id: "p1", variant_id: "v1", quantity: "2" }]);
  });
  it("falls back to the first variant when none is in stock, and leaves unmatched lines empty", () => {
    const rows = draftsFromMatches([
      { name: "Gel pens", quantity: 1, best: { score: 0.9, product: product([variant("v0", 0)]) } },
      { name: "Geometry box", quantity: 1, best: null },
    ]);
    expect(rows[0].variant_id).toBe("v0");
    expect(rows[1]).toEqual({ label: "Geometry box", product_id: "", variant_id: "", quantity: "1" });
  });
  it("works on real matcher output (demo catalogue)", async () => {
    const res = await matchBookList("Gel pens x2\nSpaceship launcher");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const rows = draftsFromMatches(res.lines);
    expect(rows[0]).toMatchObject({ label: "Gel pens", product_id: "p1", quantity: "2" });
    expect(rows[1].product_id).toBe("");
  });
});

describe("defaultAcademicYear", () => {
  it("rolls to next year from October", () => {
    expect(defaultAcademicYear(new Date(2026, 8, 30))).toBe(2026);
    expect(defaultAcademicYear(new Date(2026, 9, 1))).toBe(2027);
    expect(defaultAcademicYear(new Date(2026, 11, 31))).toBe(2027);
    expect(defaultAcademicYear(new Date(2027, 0, 2))).toBe(2027);
  });
});

describe("admin book lists (demo mode)", () => {
  it("returns the demo list with lines in order", async () => {
    const lists = await getAdminBookLists();
    expect(lists).toHaveLength(1);
    expect(lists[0].items.map((i) => i.position)).toEqual([0, 1, 2, 3]);
    expect(matchedCount(lists[0].items)).toBe(3);
  });
});

describe("school/grade picker (004d)", () => {
  const opts = [
    { id: "a", school: "Royal College", grade: "Grade 10", academic_year: 2027, lines: 5 },
    { id: "b", school: "Royal College", grade: "Grade 2", academic_year: 2027, lines: 3 },
    { id: "c", school: "Royal College", grade: "Grade 2", academic_year: 2028, lines: 4 },
    { id: "d", school: "Ananda College", grade: "Grade 1", academic_year: 2027, lines: 1 },
  ];
  it("lists schools A–Z without duplicates", () => {
    expect(pickerSchools(opts)).toEqual(["Ananda College", "Royal College"]);
  });
  it("orders a school's lists newest year first, then grade naturally", () => {
    expect(pickerGrades(opts, "Royal College").map((o) => o.id)).toEqual(["c", "b", "a"]);
    expect(pickerGrades(opts, "Nope")).toEqual([]);
  });
});

describe("linesFromSavedItems", () => {
  const v = (id: string, available = 5) => ({ id, name: id, priceMinor: 100, currency: "LKR", available });
  const products = new Map([["p1", { id: "p1", name: "Pens", slug: "pens", brand: null, image: null, variants: [v("v0", 0), v("v1")] }]]);
  it("keeps saved picks, prefers the saved variant, orders by position, marks the rest unmatched", () => {
    const lines = linesFromSavedItems([
      { label: "Geometry box", product_id: null, variant_id: null, quantity: 1, position: 2 },
      { label: "Gel pens", product_id: "p1", variant_id: "v0", quantity: 2, position: 0 },
      { label: "Old item", product_id: "gone", variant_id: null, quantity: 1, position: 1 },
    ], products);
    expect(lines.map((l) => [l.index, l.name, l.status])).toEqual([[0, "Gel pens", "matched"], [1, "Old item", "unmatched"], [2, "Geometry box", "unmatched"]]);
    expect(lines[0]).toMatchObject({ quantity: 2, variantId: "v0", best: { score: 1 } });
    expect(lines[1].best).toBeNull();
  });
  it("drops a saved variant that is no longer active", () => {
    const [l] = linesFromSavedItems([{ label: "Gel pens", product_id: "p1", variant_id: "retired", quantity: 1, position: 0 }], products);
    expect(l.status).toBe("matched");
    expect(l.variantId).toBeNull();
  });
});

describe("published book lists (demo mode)", () => {
  it("offers published lists with their line counts", async () => {
    expect(await getPublishedBookListOptions()).toEqual([
      { id: "bl1", school: "Sample Primary School, Colombo", grade: "Grade 3", academic_year: 2027, lines: 4 },
    ]);
  });
  it("never returns staff notes", async () => {
    const l = await getPublishedBookList("bl1");
    expect(l && "notes" in l).toBe(false);
    expect(await getPublishedBookList("missing")).toBeNull();
  });
  it("loads a list as review lines with saved picks and alternatives for unmatched lines", async () => {
    const res = await loadSavedBookList("bl1");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.list).toEqual({ id: "bl1", school: "Sample Primary School, Colombo", grade: "Grade 3", academicYear: 2027 });
    expect(res.lines.map((l) => l.status)).toEqual(["matched", "matched", "matched", "unmatched"]);
    expect(res.lines[0]).toMatchObject({ name: "CR exercise books", quantity: 4, variantId: "p3-v0" });
    expect(res.lines[0].best?.product.variants.length).toBeGreaterThan(0);
    for (const a of res.lines[3].alternatives) expect(a.product.variants.length).toBeGreaterThan(0);
  });
  it("refuses unknown lists", async () => {
    expect(await loadSavedBookList("nope")).toEqual({ ok: false, error: "That list isn't available any more." });
    expect((await loadSavedBookList("")).ok).toBe(false);
  });
});
