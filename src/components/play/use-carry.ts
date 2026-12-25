"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { magnet, startCarry, stepCarry, type Carry } from "@/lib/play/carry";
import { isDropHit, type Point } from "@/lib/play/hit-test";
import type { StageProduct } from "@/lib/play/stage";
import { MOUTH, nearness, TOTE_H, TOTE_W } from "@/lib/play/tote";

/** Where a loose product is: the point it hangs from, its tilt and its scale. */
export type Pose = Pick<Carry, "x" | "y" | "angle" | "scale">;

/** Products hang from a point this far down their height. */
export const HOLD = 0.18;
/** Lifts a product clear of the fingertip so it can be seen on a phone. */
const TOUCH_RAISE = 48;
/** Letting go this close to where it was picked up is never a drop. */
const MIN_TRAVEL = 24;

export const poseTransform = (p: Pose) =>
  `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-${HOLD * 100}%) rotate(${p.angle}deg) scale(${p.scale})`;

/** The product's resting pose on the shelf, and its height in pixels. */
export function shelfPose(art: HTMLElement): { pose: Pose; height: number } {
  const r = (art.querySelector("[data-art]") ?? art).getBoundingClientRect();
  return { pose: { x: r.left + r.width / 2, y: r.top + r.height * HOLD, angle: 0, scale: 1 }, height: r.height };
}

export function mouthOf(bag: HTMLElement): Point {
  const r = bag.getBoundingClientRect();
  return { x: r.left + (MOUTH.x / TOTE_W) * r.width, y: r.top + (MOUTH.y / TOTE_H) * r.height };
}

export interface Carried { product: StageProduct; art: HTMLElement; height: number; from: Pose }

interface Options {
  bagRef: RefObject<HTMLElement | null>;
  reduced: boolean;
  /** Called every frame with 0–1, and with null when the product is let go. */
  onNear: (near: number | null) => void;
  onDrop: (carried: Carried, pose: Pose, inBag: boolean) => void;
}

/** Carries one product at a time with the pointer, outside React's render loop. */
export function useCarry({ bagRef, reduced, onNear, onDrop }: Options) {
  const ghostRef = useRef<HTMLDivElement>(null);
  const [carried, setCarried] = useState<Carried | null>(null);
  const session = useRef<{ start: Point; pointer: Point; pointerId: number; raise: number } | null>(null);
  const handlers = useRef({ onNear, onDrop });
  useEffect(() => { handlers.current = { onNear, onDrop }; });

  const lift = useCallback((product: StageProduct, art: HTMLElement, pointer: Point, touch: boolean, pointerId: number) => {
    if (session.current) return;
    session.current = { start: pointer, pointer, pointerId, raise: touch ? TOUCH_RAISE : 0 };
    if (touch) navigator.vibrate?.(10);
    const { pose, height } = shelfPose(art);
    setCarried({ product, art, height, from: pose });
  }, []);

  useEffect(() => {
    if (!carried) return;
    let carry = startCarry(carried.from);
    let near = 0;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const s = session.current;
      const bag = bagRef.current;
      if (!s || !bag) return;
      const mouth = mouthOf(bag);
      const hand = { x: s.pointer.x, y: s.pointer.y - s.raise };
      near = nearness(hand, mouth, bag.clientWidth);
      const target = reduced ? hand : magnet(hand, mouth, near);
      carry = reduced ? { ...startCarry(target), scale: 1 } : stepCarry(carry, target, near, (now - last) / 1000);
      last = now;
      if (ghostRef.current) ghostRef.current.style.transform = poseTransform(carry);
      handlers.current.onNear(near);
      frame = requestAnimationFrame(tick);
    };

    const finish = (dropped: boolean) => {
      const s = session.current;
      if (!s) return;
      session.current = null;
      cancelAnimationFrame(frame);
      const travelled = Math.hypot(s.pointer.x - s.start.x, s.pointer.y - s.start.y) > MIN_TRAVEL;
      const ghost = ghostRef.current?.getBoundingClientRect();
      const zone = bagRef.current?.getBoundingClientRect();
      const over = !!ghost && !!zone && isDropHit(ghost, zone);
      handlers.current.onNear(null);
      setCarried(null);
      handlers.current.onDrop(carried, carry, dropped && travelled && (near >= 0.55 || over));
    };

    const mine = (e: PointerEvent) => e.pointerId === session.current?.pointerId;
    const move = (e: PointerEvent) => { if (mine(e) && session.current) session.current.pointer = { x: e.clientX, y: e.clientY }; };
    const up = (e: PointerEvent) => { if (mine(e)) { move(e); finish(true); } };
    const cancel = (e: PointerEvent) => { if (mine(e)) finish(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") finish(false); };
    const blur = () => finish(false);

    const root = document.documentElement;
    root.style.cursor = "grabbing";
    frame = requestAnimationFrame(tick);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    window.addEventListener("blur", blur);
    return () => {
      root.style.cursor = "";
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", blur);
    };
  }, [carried, bagRef, reduced]);

  return { ghostRef, carried, lift };
}
