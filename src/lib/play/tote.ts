// Pure shape and packing maths for the /play tote. No DOM access, so the bag's
// states (opening, filling, emptying) are unit-testable.
import type { BasketItem } from "@/lib/play/basket";
import type { Point } from "@/lib/play/hit-test";

/** Drawing space of the tote; everything below is in these units. */
export const TOTE_W = 320;
export const TOTE_H = 350;
/** Middle of the opening. */
export const MOUTH = { x: 160, y: 128 } as const;
/** Height of a product standing in the bag. */
export const PACKED_H = 150;
export const MAX_PACKED = 7;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export interface ToteShape {
  lining: string;
  front: string;
  hem: string;
  backHandle: string;
  frontHandle: string;
  foldLeft: string;
  foldRight: string;
}

/** Outline of the tote for how open (0–1) and how full (0–1) it is. */
export function toteShape(openness: number, fullness: number): ToteShape {
  const o = clamp01(openness);
  const f = clamp01(fullness);
  const half = 110 + f * 18 + o * 8;
  const l = 160 - half;
  const r = 160 + half;
  const t = MOUTH.y;
  const b = 338;
  const bulge = 6 + f * 22;
  const front = t + 6 + o * 48; // lowest point of the front rim
  const back = t - 6 - o * 38; // highest point of the back rim
  const rim = 2 * front - t; // curve control points
  const backRim = 2 * back - t;
  const n = (v: number) => Math.round(v * 100) / 100;
  const p = (s: TemplateStringsArray, ...v: number[]) => s.reduce((out, part, i) => out + part + (i < v.length ? n(v[i]) : ""), "");
  return {
    lining: p`M${l},${t}Q160,${backRim} ${r},${t}Q160,${rim} ${l},${t}Z`,
    front: p`M${l},${t}Q160,${rim} ${r},${t}C${r + bulge},${t + 80} ${r + bulge},${b - 60} ${r - 6},${b - 14}Q${r - 10},${b} ${r - 34},${b}L${l + 34},${b}Q${l + 10},${b} ${l + 6},${b - 14}C${l - bulge},${b - 60} ${l - bulge},${t + 80} ${l},${t}Z`,
    hem: p`M${l + 2},${t + 15}Q160,${rim + 15} ${r - 2},${t + 15}`,
    backHandle: p`M110,${back + 6}C110,${22 - o * 24} 210,${22 - o * 24} 210,${back + 6}`,
    frontHandle: p`M108,${front + 30}C${104 - o * 14},${30 + o * 152} ${216 + o * 14},${30 + o * 152} 212,${front + 30}`,
    foldLeft: p`M${l + 24},${t + 62}Q${l + 42 - bulge},${t + 126} ${l + 32},${b - 26}`,
    foldRight: p`M${r - 24},${t + 62}Q${r - 42 + bulge},${t + 126} ${r - 32},${b - 26}`,
  };
}

/** How full the bag looks for an item count: always grows, never quite reaches 1. */
export function fullness(count: number): number {
  return count <= 0 ? 0 : 1 - Math.exp(-count / 4.5);
}

export type FillLevel = "empty" | "light" | "half" | "full";
export function fillLevel(count: number): FillLevel {
  if (count <= 0) return "empty";
  if (count <= 2) return "light";
  return count <= 5 ? "half" : "full";
}

/** 0 when `point` is a bag-width or more from the mouth, 1 when right over it. */
export function nearness(point: Point, mouth: Point, bagWidth: number): number {
  if (bagWidth <= 0) return 0;
  const d = Math.hypot(point.x - mouth.x, point.y - mouth.y) / bagWidth;
  return clamp01((1.05 - d) / 0.7);
}

export interface PackedItem {
  key: string;
  item: BasketItem;
  /** Centre x and top y in tote units, tilt in degrees, stacking order. */
  x: number;
  top: number;
  rotate: number;
  z: number;
}

// Hand-placed so each new item is visible beside the ones already in.
const SLOTS = [
  { x: 108, top: 70, rotate: -7, z: 5 },
  { x: 212, top: 74, rotate: 7, z: 6 },
  { x: 160, top: 62, rotate: -2, z: 4 },
  { x: 128, top: 46, rotate: -5, z: 2 },
  { x: 194, top: 48, rotate: 5, z: 3 },
  { x: 160, top: 84, rotate: 3, z: 7 },
  { x: 162, top: 36, rotate: 1, z: 1 },
];

/**
 * Which items stand in the bag. Every product gets a place before any gets a
 * second one; when there are more products than places, the newest are shown.
 */
export function packItems(lines: BasketItem[], max = MAX_PACKED): PackedItem[] {
  const limit = Math.min(max, SLOTS.length);
  const shown = lines.slice(-limit);
  const units = shown.map((item) => ({ key: `${item.variantId}:0`, item }));
  for (let n = 1; units.length < limit && shown.some((l) => l.quantity > n); n++) {
    for (const item of shown) {
      if (item.quantity > n && units.length < limit) units.push({ key: `${item.variantId}:${n}`, item });
    }
  }
  return units.map((u, i) => ({ ...u, ...SLOTS[i] }));
}
