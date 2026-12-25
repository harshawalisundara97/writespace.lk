// Pure motion of a product being carried: it trails the pointer slightly and
// swings from the point it is held by. Fixed time steps keep the feel identical
// on 60 Hz and 120 Hz screens.
import type { Point } from "@/lib/play/hit-test";

export interface Carry { x: number; y: number; angle: number; spin: number; scale: number }

const STEP = 1 / 120;
const MAX_ANGLE = 24;

export function startCarry(at: Point): Carry {
  return { x: at.x, y: at.y, angle: 0, spin: 0, scale: 1 };
}

/** Advance by `dt` seconds towards `target`. Near the bag it shrinks and steadies. */
export function stepCarry(c: Carry, target: Point, near: number, dt: number): Carry {
  let { x, y, angle, spin, scale } = c;
  const steps = Math.min(8, Math.max(1, Math.round(dt / STEP)));
  for (let i = 0; i < steps; i++) {
    const dx = (target.x - x) * 0.2;
    x += dx;
    y += (target.y - y) * 0.2;
    const lean = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, -dx * 3.2)) * (1 - near * 0.6);
    spin = (spin + (lean - angle) * 0.03) * 0.92;
    angle += spin;
    scale += (1.1 - near * 0.22 - scale) * 0.09;
  }
  return { x, y, angle, spin, scale };
}

/** Pull the carried item gently towards the bag's mouth once it is close. */
export function magnet(pointer: Point, mouth: Point, near: number): Point {
  const pull = Math.max(0, near - 0.4) * 0.6;
  return { x: pointer.x + (mouth.x - pointer.x) * pull, y: pointer.y + (mouth.y - pointer.y) * pull };
}
