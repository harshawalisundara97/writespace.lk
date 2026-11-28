import { describe, it, expect } from "vitest";
import { expandQuery, normalizeTerm, rankProducts, scoreProduct, toWebsearch, wordSimilarity } from "@/lib/search/expand";

const syn = [
  { term: "exercise book", alternatives: ["notebook"] },
  { term: "book", alternatives: ["notebook"] },
  { term: "rubber", alternatives: ["eraser"] },
  { term: "biro", alternatives: ["ballpoint pen", "pen"] },
  { term: "පොත", alternatives: ["notebook"] },
];

const products = [
  { name: "A5 Dotted Notebook", brand: "PaperCo", description: "Dotted pages" },
  { name: "Rainbow Gel Pens (12-pack)", brand: "DooWrite", description: "Glitter gel pens" },
  { name: "Jumbo Crayons (24)", brand: "DooWrite", description: "Chunky crayons" },
  { name: "Soft Eraser", brand: "Clean", description: null },
];

describe("normalizeTerm", () => {
  it("lower-cases, strips operators/punctuation, collapses spaces", () => {
    expect(normalizeTerm('  A5 -"Notebook"  (or) ')).toBe("a5 notebook or");
    expect(normalizeTerm("Gel—Pens!!")).toBe("gel pens");
  });
  it("keeps Sinhala and Tamil letters (incl. ZWJ)", () => {
    expect(normalizeTerm("අභ්‍යාස පොත")).toBe("අභ්‍යාස පොත");
    expect(normalizeTerm("பேனா")).toBe("பேனா");
  });
  it("caps length at 80", () => { expect(normalizeTerm("a".repeat(200))).toHaveLength(80); });
});

describe("expandQuery", () => {
  it("returns just the term when no synonym matches", () => {
    expect(expandQuery("gel pens", syn)).toEqual(["gel pens"]);
  });
  it("replaces whole-word synonyms inside the term", () => {
    expect(expandQuery("A5 exercise book", syn)).toEqual(["a5 exercise book", "a5 notebook"]);
  });
  it("prefers the longest synonym and skips ones it contains", () => {
    expect(expandQuery("exercise book", syn)).toEqual(["exercise book", "notebook"]);
  });
  it("does not match inside other words", () => {
    expect(expandQuery("rubbery", syn)).toEqual(["rubbery"]);
    expect(expandQuery("notebooks", syn)).toEqual(["notebooks"]);
  });
  it("adds one variant per alternative", () => {
    expect(expandQuery("blue biro", syn)).toEqual(["blue biro", "blue ballpoint pen", "blue pen"]);
  });
  it("handles Sinhala synonyms", () => {
    expect(expandQuery("පොත", syn)).toEqual(["පොත", "notebook"]);
  });
  it("returns [] for blank input", () => { expect(expandQuery("  !! ", syn)).toEqual([]); });
});

describe("toWebsearch", () => {
  it("ORs variants", () => { expect(toWebsearch(["a5 exercise book", "a5 notebook"])).toBe("a5 exercise book or a5 notebook"); });
});

describe("wordSimilarity", () => {
  it("scores typos of a word in the text highly", () => {
    expect(wordSimilarity("notbook", "A5 Dotted Notebook")).toBeGreaterThanOrEqual(0.45);
    expect(wordSimilarity("crayns", "Jumbo Crayons (24)")).toBeGreaterThanOrEqual(0.45);
  });
  it("scores unrelated words low", () => {
    expect(wordSimilarity("stapler", "A5 Dotted Notebook")).toBeLessThan(0.45);
  });
  it("is 1 for an exact word", () => { expect(wordSimilarity("gel", "Rainbow Gel Pens")).toBe(1); });
});

describe("scoreProduct / rankProducts", () => {
  it("ranks exact name phrase > all words > fuzzy", () => {
    expect(scoreProduct(products[0], ["dotted notebook"])).toBe(3);
    expect(scoreProduct(products[0], ["notebook paperco"])).toBe(2);
    const fuzzy = scoreProduct(products[0], ["notbook"]);
    expect(fuzzy).toBeGreaterThan(0);
    expect(fuzzy).toBeLessThan(2);
    expect(scoreProduct(products[0], ["stapler"])).toBe(0);
  });
  it("finds products through synonyms and typos", () => {
    expect(rankProducts(products, expandQuery("exercise book", syn)).map((p) => p.name)).toEqual(["A5 Dotted Notebook"]);
    expect(rankProducts(products, expandQuery("rubber", syn)).map((p) => p.name)).toEqual(["Soft Eraser"]);
    expect(rankProducts(products, expandQuery("crayns", syn)).map((p) => p.name)).toEqual(["Jumbo Crayons (24)"]);
  });
  it("matches brand and returns nothing for gibberish", () => {
    expect(rankProducts(products, ["doowrite"]).length).toBe(2);
    expect(rankProducts(products, ["zzqx"])).toEqual([]);
  });
  it("respects the limit", () => { expect(rankProducts(products, ["doowrite"], 1)).toHaveLength(1); });
});
