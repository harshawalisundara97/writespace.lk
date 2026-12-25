import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { BasketItem } from "@/lib/play/basket";
import { magnet, startCarry, stepCarry } from "@/lib/play/carry";
import { cutoutFor } from "@/lib/play/cutouts";
import { fillLevel, fullness, MAX_PACKED, nearness, packItems, toteShape } from "@/lib/play/tote";

const line = (id: string, quantity = 1): BasketItem => ({
  variantId: id, productId: id, slug: id, name: id, variantName: null,
  unitPriceMinor: 100, currency: "LKR", imageUrl: null, quantity, available: null,
});
const ids = (lines: BasketItem[]) => packItems(lines).map((p) => p.key);

describe("tote shape", () => {
  it("changes when it opens and when it fills", () => {
    const shut = toteShape(0, 0);
    expect(toteShape(1, 0).front).not.toBe(shut.front);
    expect(toteShape(1, 0).lining).not.toBe(shut.lining);
    expect(toteShape(0, 1).front).not.toBe(shut.front);
  });

  it("clamps out-of-range input, so a springy overshoot can't distort it", () => {
    expect(toteShape(1.4, -0.2)).toEqual(toteShape(1, 0));
  });
});

describe("fullness", () => {
  it("is 0 when empty and grows with every item without passing 1", () => {
    expect(fullness(0)).toBe(0);
    for (let n = 1; n <= 40; n++) {
      expect(fullness(n)).toBeGreaterThan(fullness(n - 1));
      expect(fullness(n)).toBeLessThanOrEqual(1);
    }
  });

  it("names the fill level", () => {
    expect([0, 1, 2, 3, 5, 6, 50].map(fillLevel)).toEqual(["empty", "light", "light", "half", "half", "full", "full"]);
  });
});

describe("nearness", () => {
  const mouth = { x: 500, y: 500 };
  it("is 1 over the mouth, 0 far away, and rises on approach", () => {
    expect(nearness(mouth, mouth, 200)).toBe(1);
    expect(nearness({ x: 100, y: 500 }, mouth, 200)).toBe(0);
    expect(nearness({ x: 370, y: 500 }, mouth, 200)).toBeGreaterThan(nearness({ x: 330, y: 500 }, mouth, 200));
    expect(nearness(mouth, mouth, 0)).toBe(0);
  });
});

describe("packItems", () => {
  it("shows every product before repeating one", () => {
    expect(ids([line("a", 3), line("b", 1)])).toEqual(["a:0", "b:0", "a:1", "a:2"]);
  });

  it("never shows more than fits, and keeps the newest products", () => {
    const many = Array.from({ length: 10 }, (_, i) => line(`p${i}`, 2));
    expect(packItems(many)).toHaveLength(MAX_PACKED);
    expect(ids(many)).toContain("p9:0");
    expect(ids(many)).not.toContain("p0:0");
    expect(packItems([line("a", 99)])).toHaveLength(MAX_PACKED);
  });

  it("is empty for an empty bag", () => expect(packItems([])).toEqual([]));
});

describe("carrying", () => {
  it("swings against the movement, then hangs straight at the pointer", () => {
    const target = { x: 300, y: 0 };
    let c = startCarry({ x: 0, y: 0 });
    for (let i = 0; i < 6; i++) c = stepCarry(c, target, 0, 1 / 60);
    expect(c.angle).toBeLessThan(0);
    for (let i = 0; i < 300; i++) c = stepCarry(c, target, 0, 1 / 60);
    expect(c.x).toBeCloseTo(300, 1);
    expect(c.angle).toBeCloseTo(0, 1);
  });

  it("feels the same at 60 Hz and 120 Hz", () => {
    let a = startCarry({ x: 0, y: 0 });
    let b = a;
    for (let i = 0; i < 30; i++) a = stepCarry(a, { x: 200, y: 80 }, 0, 1 / 60);
    for (let i = 0; i < 60; i++) b = stepCarry(b, { x: 200, y: 80 }, 0, 1 / 120);
    expect(a).toEqual(b);
  });

  it("is only drawn to the bag when close", () => {
    expect(magnet({ x: 0, y: 0 }, { x: 100, y: 0 }, 0.2)).toEqual({ x: 0, y: 0 });
    expect(magnet({ x: 0, y: 0 }, { x: 100, y: 0 }, 1).x).toBeGreaterThan(0);
  });
});

describe("cutoutFor", () => {
  it("finds our own cut-out by filename, wherever the photo is hosted", () => {
    const url = cutoutFor("https://cdn.example/x/atlas-colour-pens-6.webp?v=2");
    expect(url).toBe("/images/products/cutouts/atlas-colour-pens-6.webp");
    expect(existsSync(`public${url}`)).toBe(true);
  });

  it("returns null for other photos and for no photo", () => {
    expect(cutoutFor("/images/products/something-else.webp")).toBeNull();
    expect(cutoutFor(null)).toBeNull();
  });
});
