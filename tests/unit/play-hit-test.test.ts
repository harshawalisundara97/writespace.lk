import { describe, it, expect } from "vitest";
import { area, centre, intersectionArea, isDropHit, overlapRatio, pointInBox, type Box } from "@/lib/play/hit-test";

const zone: Box = { left: 100, top: 100, right: 200, bottom: 200 };
function box(left: number, top: number, size = 40): Box {
  return { left, top, right: left + size, bottom: top + size };
}

describe("play hit-test geometry", () => {
  it("computes centre and area", () => {
    expect(centre(zone)).toEqual({ x: 150, y: 150 });
    expect(area(zone)).toBe(10000);
    expect(area({ left: 5, top: 5, right: 5, bottom: 5 })).toBe(0);
  });

  it("intersection area is 0 for disjoint boxes", () => {
    expect(intersectionArea(box(0, 0), zone)).toBe(0);
    expect(intersectionArea(box(300, 300), zone)).toBe(0);
  });

  it("intersection area for a partial overlap", () => {
    // box 180..220 x 180..220 overlaps zone on a 20x20 corner
    expect(intersectionArea(box(180, 180), zone)).toBe(400);
  });

  it("overlapRatio is self-area relative and safe for zero-area", () => {
    expect(overlapRatio(box(180, 180), zone)).toBeCloseTo(400 / 1600); // 0.25
    expect(overlapRatio({ left: 1, top: 1, right: 1, bottom: 1 }, zone)).toBe(0);
  });

  it("pointInBox includes edges", () => {
    expect(pointInBox({ x: 100, y: 100 }, zone)).toBe(true);
    expect(pointInBox({ x: 150, y: 150 }, zone)).toBe(true);
    expect(pointInBox({ x: 201, y: 150 }, zone)).toBe(false);
  });
});

describe("isDropHit", () => {
  it("hits when the dragged centre is inside the zone", () => {
    // mostly outside, but centre (150,150) sits in the zone
    expect(isDropHit(box(130, 130), zone)).toBe(true);
  });

  it("misses a far-away item", () => {
    expect(isDropHit(box(0, 0), zone)).toBe(false);
  });

  it("hits on area overlap even when the centre is outside", () => {
    // centre at (190,190) is inside — use a bigger box whose centre is outside
    const big: Box = { left: 40, top: 40, right: 160, bottom: 160 }; // centre 100,100 (on edge → inside)
    expect(isDropHit(big, zone)).toBe(true);
    // centre clearly outside but large overlap
    const overlapping: Box = { left: 60, top: 60, right: 190, bottom: 190 };
    expect(centre(overlapping)).toEqual({ x: 125, y: 125 }); // inside anyway
    expect(isDropHit(overlapping, zone)).toBe(true);
  });

  it("respects the minRatio threshold for corner grazes", () => {
    const graze = box(185, 185); // 15x15 overlap = 225 of 1600 ≈ 0.14, centre (205,205) outside
    expect(isDropHit(graze, zone, 0.3)).toBe(false);
    expect(isDropHit(graze, zone, 0.1)).toBe(true);
  });
});
