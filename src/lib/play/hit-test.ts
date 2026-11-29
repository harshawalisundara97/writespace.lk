// Pure drag-and-drop hit-testing for the /play experience (WS-001).
// No DOM access here so it is trivially unit-testable; callers pass plain
// rectangles obtained from getBoundingClientRect().

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Centre point of a box. */
export function centre(b: Box): Point {
  return { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 };
}

/** Area of the overlapping region of two boxes (0 when they don't touch). */
export function intersectionArea(a: Box, b: Box): number {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (w <= 0 || h <= 0) return 0;
  return w * h;
}

/** Area of a box (clamped at 0 for degenerate boxes). */
export function area(b: Box): number {
  return Math.max(0, b.right - b.left) * Math.max(0, b.bottom - b.top);
}

/**
 * Fraction of `dragged` that overlaps `zone`, in [0, 1].
 * A zero-area dragged box reports 0.
 */
export function overlapRatio(dragged: Box, zone: Box): number {
  const self = area(dragged);
  if (self <= 0) return 0;
  return intersectionArea(dragged, zone) / self;
}

/** True when `point` lies inside `box` (inclusive edges). */
export function pointInBox(point: Point, box: Box): boolean {
  return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
}

/**
 * A drop counts as a hit when either the dragged item's centre lands inside the
 * zone, or at least `minRatio` of its area overlaps the zone. The centre rule
 * makes small, decisive drops feel right; the ratio rule catches big items
 * dragged partly over the basket.
 */
export function isDropHit(dragged: Box, zone: Box, minRatio = 0.3): boolean {
  if (pointInBox(centre(dragged), zone)) return true;
  return overlapRatio(dragged, zone) >= minRatio;
}
