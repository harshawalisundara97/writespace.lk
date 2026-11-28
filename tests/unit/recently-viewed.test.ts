import { describe, expect, it } from "vitest";
import {
  MAX_RECENT, RECENT_KEY, parseRecent, pushRecent, readRecent, writeRecent, type RecentItem,
} from "@/lib/catalog/recently-viewed";

const item = (id: string, extra: Partial<RecentItem> = {}): RecentItem => ({
  productId: id, slug: `p-${id}`, name: `Product ${id}`, brand: null,
  price_minor: 10000, compare_at_minor: null, currency: "LKR", imageUrl: null, ...extra,
});

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
    data,
  };
}

const throwing = {
  getItem: () => { throw new Error("SecurityError"); },
  setItem: () => { throw new Error("QuotaExceededError"); },
};

describe("pushRecent", () => {
  it("puts the newest item first", () => {
    expect(pushRecent([item("a")], item("b")).map((i) => i.productId)).toEqual(["b", "a"]);
  });

  it("de-duplicates by product and moves it to the front with fresh data", () => {
    const list = pushRecent([item("a"), item("b", { price_minor: 1 })], item("b", { price_minor: 2 }));
    expect(list.map((i) => i.productId)).toEqual(["b", "a"]);
    expect(list[0].price_minor).toBe(2);
  });

  it(`caps the list at ${MAX_RECENT}`, () => {
    let list: RecentItem[] = [];
    for (let i = 0; i < 20; i++) list = pushRecent(list, item(String(i)));
    expect(list).toHaveLength(MAX_RECENT);
    expect(list[0].productId).toBe("19");
    expect(list.at(-1)!.productId).toBe("8");
  });
});

describe("parseRecent", () => {
  it("returns [] for missing or malformed data", () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent("not json")).toEqual([]);
    expect(parseRecent('{"a":1}')).toEqual([]);
  });

  it("drops invalid entries and duplicates, and caps the result", () => {
    const raw = JSON.stringify([
      item("a"), { productId: "x" }, null, item("a"), { ...item("b"), price_minor: "12" },
      ...Array.from({ length: 20 }, (_, i) => item(`n${i}`)),
    ]);
    const list = parseRecent(raw);
    expect(list[0].productId).toBe("a");
    expect(list.filter((i) => i.productId === "a")).toHaveLength(1);
    expect(list.some((i) => i.productId === "b" || i.productId === "x")).toBe(false);
    expect(list).toHaveLength(MAX_RECENT);
  });
});

describe("storage helpers", () => {
  it("round-trips through storage", () => {
    const s = memoryStorage();
    writeRecent(s, [item("a")]);
    expect(s.data.has(RECENT_KEY)).toBe(true);
    expect(readRecent(s).map((i) => i.productId)).toEqual(["a"]);
  });

  it("never throws when storage is unavailable", () => {
    expect(readRecent(throwing)).toEqual([]);
    expect(() => writeRecent(throwing, [item("a")])).not.toThrow();
    expect(readRecent(null)).toEqual([]);
    expect(() => writeRecent(null, [])).not.toThrow();
  });
});
