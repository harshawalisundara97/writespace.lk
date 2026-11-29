"use client";

import { useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion, useDragControls } from "motion/react";
import { Plus } from "lucide-react";
import { formatMoney } from "@/lib/pricing/money";
import { isDropHit } from "@/lib/play/hit-test";
import type { StageProduct } from "@/lib/play/stage";

const GRADIENTS = [
  "from-[#ffd9cf] to-[#ffb3a0]",
  "from-[#d7d4ff] to-[#b3aef0]",
  "from-[#cdeee6] to-[#9fe0d0]",
  "from-[#ffe9bd] to-[#ffcf7a]",
  "from-[#e9e2d6] to-[#d6c8b2]",
];
function hashIndex(id: string, mod: number) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % mod;
}

export interface ProductObjectProps {
  product: StageProduct;
  index: number;
  basketRef: RefObject<HTMLElement | null>;
  onAdd: (product: StageProduct, origin: { x: number; y: number }) => void;
  onDragActiveChange?: (active: boolean) => void;
}

const MAX_TILT = 12;
// How long a touch must rest on a card before it becomes draggable. Below this,
// a touch that moves is treated as a page scroll — so the stage scrolls normally
// and only a deliberate long-press picks a product up (keeps touch scrolling
// working; the tap `+` button stays the primary non-drag path).
const LONG_PRESS_MS = 200;
const MOVE_CANCEL_PX = 10;

export function ProductObject({ product, index, basketRef, onAdd, onDragActiveChange }: ProductObjectProps) {
  const reduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const dragControls = useDragControls();

  // Long-press state for touch pick-up.
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressStart = useRef<{ x: number; y: number } | null>(null);

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const srx = useSpring(rotateX, { stiffness: 150, damping: 15 });
  const sry = useSpring(rotateY, { stiffness: 150, damping: 15 });

  const grad = GRADIENTS[hashIndex(product.id, GRADIENTS.length)];
  const soldOut = product.available != null && product.available <= 0;
  const onSale = product.compareAtMinor != null && product.compareAtMinor > product.priceMinor;

  function setTilt(e: ReactPointerEvent) {
    if (reduce || draggingRef.current) return;
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5; // -0.5..0.5
    const py = (e.clientY - r.top) / r.height - 0.5;
    rotateY.set(px * MAX_TILT * 2);
    rotateX.set(-py * MAX_TILT * 2);
  }
  function resetTilt() {
    rotateX.set(0);
    rotateY.set(0);
  }

  function clearPress() {
    if (pressTimer.current != null) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    pressStart.current = null;
  }

  function onPointerDown(e: ReactPointerEvent) {
    if (soldOut) return;
    // Let the tap `+` button handle its own press.
    if ((e.target as HTMLElement).closest("button")) return;
    if (e.pointerType === "mouse") {
      // Mouse: begin dragging immediately.
      dragControls.start(e);
      return;
    }
    // Touch / pen: arm a long-press; a move before it fires = scroll instead.
    pressStart.current = { x: e.clientX, y: e.clientY };
    pressTimer.current = setTimeout(() => {
      pressTimer.current = null;
      dragControls.start(e);
    }, LONG_PRESS_MS);
  }

  function onPointerMove(e: ReactPointerEvent) {
    setTilt(e);
    if (pressStart.current && pressTimer.current != null) {
      const dx = Math.abs(e.clientX - pressStart.current.x);
      const dy = Math.abs(e.clientY - pressStart.current.y);
      if (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX) clearPress();
    }
  }

  function cardCentre() {
    const r = cardRef.current?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 };
  }

  function handleDragEnd() {
    draggingRef.current = false;
    onDragActiveChange?.(false);
    resetTilt();
    if (soldOut) return;
    const zone = basketRef.current?.getBoundingClientRect();
    const dragged = cardRef.current?.getBoundingClientRect();
    if (!zone || !dragged) return;
    const hit = isDropHit(
      { left: dragged.left, top: dragged.top, right: dragged.right, bottom: dragged.bottom },
      { left: zone.left, top: zone.top, right: zone.right, bottom: zone.bottom },
    );
    if (hit) onAdd(product, cardCentre());
  }

  function tapAdd() {
    if (soldOut) return;
    onAdd(product, cardCentre());
  }

  return (
    <div style={{ perspective: 900 }} className="select-none">
      <motion.div
        ref={cardRef}
        drag={!soldOut}
        dragControls={dragControls}
        dragListener={false}
        dragSnapToOrigin
        dragMomentum={false}
        dragElastic={0.12}
        onDragStart={() => {
          draggingRef.current = true;
          onDragActiveChange?.(true);
          clearPress();
          resetTilt();
        }}
        onDragEnd={handleDragEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={clearPress}
        onPointerCancel={clearPress}
        onPointerLeave={() => { clearPress(); resetTilt(); }}
        whileDrag={reduce ? undefined : { scale: 1.08, zIndex: 60 }}
        style={{
          rotateX: reduce ? 0 : srx,
          rotateY: reduce ? 0 : sry,
          transformStyle: "preserve-3d",
          // Allow vertical page scroll to start on a card; a long-press still
          // picks it up (pointer capture then takes over the gesture).
          touchAction: "pan-y",
        }}
        initial={reduce ? false : { opacity: 0, y: 28 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.06, 0.4) }}
        className={`group relative ${soldOut ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing"}`}
        aria-roledescription="draggable product"
      >
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-line bg-paper-2 shadow-card">
          <div
            className={`absolute inset-0 bg-gradient-to-br ${grad}`}
            style={{ backgroundImage: `url(${product.imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }}
          />
          {onSale && (
            <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-white shadow-card">Sale</span>
          )}
          {soldOut && (
            <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-paper">Sold out</span>
          )}
          {/* tap / keyboard fallback — the accessible way to add without dragging */}
          {!soldOut && (
            <button
              type="button"
              onClick={tapAdd}
              aria-label={`Add ${product.name} to basket`}
              className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-ink text-paper shadow-lift transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="mt-3 space-y-0.5 px-1" style={{ transform: "translateZ(30px)" }}>
          {product.brand && <p className="text-xs uppercase tracking-wide text-ink-soft">{product.brand}</p>}
          <h3 className="line-clamp-1 font-medium text-ink">{product.name}</h3>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-ink">{formatMoney(product.priceMinor, product.currency)}</span>
            {onSale && <span className="text-sm text-ink-soft line-through">{formatMoney(product.compareAtMinor!, product.currency)}</span>}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
