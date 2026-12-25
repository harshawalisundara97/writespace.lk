"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { Plus } from "lucide-react";
import { ItemArt } from "@/components/play/item-art";
import type { Point } from "@/lib/play/hit-test";
import type { StageProduct } from "@/lib/play/stage";
import { formatMoney } from "@/lib/pricing/money";

export interface ProductObjectProps {
  product: StageProduct;
  /** The product is in the shopper's hand or flying, so its place is empty. */
  lifted: boolean;
  onLift: (product: StageProduct, art: HTMLElement, pointer: Point, touch: boolean, pointerId: number) => void;
  onAdd: (product: StageProduct, art: HTMLElement) => void;
  /** The + button is hovered or focused: the bag gets ready. */
  onReady: (ready: boolean) => void;
}

// A touch must rest this long before it picks a product up. A touch that moves
// sooner is a page scroll, so the shelf still scrolls normally.
const LONG_PRESS_MS = 180;
const MOVE_CANCEL_PX = 10;

export function ProductObject({ product, lifted, onLift, onAdd, onReady }: ProductObjectProps) {
  const artRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; at: Point } | null>(null);
  const held = useRef(false);

  const soldOut = product.available != null && product.available <= 0;
  const onSale = product.compareAtMinor != null && product.compareAtMinor > product.priceMinor;

  // Once a product is in hand the page must not scroll under it. React's touch
  // listeners are passive, so this one is attached directly.
  useEffect(() => {
    const el = artRef.current;
    if (!el) return;
    const hold = (e: TouchEvent) => { if (held.current && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", hold, { passive: false });
    return () => {
      el.removeEventListener("touchmove", hold);
      if (press.current) clearTimeout(press.current.timer);
    };
  }, []);

  function clearPress() {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (soldOut || !e.isPrimary || e.button !== 0) return;
    const art = e.currentTarget;
    const at = { x: e.clientX, y: e.clientY };
    const { pointerId } = e;
    held.current = false;
    if (e.pointerType === "mouse") {
      e.preventDefault();
      onLift(product, art, at, false, pointerId);
      return;
    }
    clearPress();
    press.current = {
      at,
      timer: setTimeout(() => {
        press.current = null;
        held.current = true;
        onLift(product, art, at, true, pointerId);
      }, LONG_PRESS_MS),
    };
  }

  function onPointerMove(e: ReactPointerEvent) {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.at.x, e.clientY - p.at.y) > MOVE_CANCEL_PX) clearPress();
  }

  return (
    <article className="group flex flex-col items-center text-center">
      <div
        ref={artRef}
        role="group"
        aria-roledescription="draggable product"
        aria-label={product.name}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={clearPress}
        onPointerCancel={clearPress}
        onContextMenu={(e) => { if (held.current || press.current) e.preventDefault(); }}
        className={`relative flex h-36 w-full select-none items-end justify-center [-webkit-touch-callout:none] [touch-action:pan-y] sm:h-44 ${soldOut ? "cursor-not-allowed opacity-50" : "cursor-grab"}`}
      >
        <span aria-hidden className={`absolute -bottom-1.5 h-3 w-24 rounded-[50%] bg-ink/25 blur-[5px] transition duration-300 ${lifted ? "scale-50 opacity-0" : "group-hover:scale-90 group-hover:opacity-60"}`} />
        <span
          data-art
          className={`relative flex h-full max-w-[75%] items-end justify-center ${lifted ? "opacity-0" : "transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-2 motion-safe:group-hover:-rotate-2"}`}
        >
          <ItemArt name={product.name} imageUrl={product.imageUrl} />
        </span>
        {(onSale || soldOut) && (
          <span className={`pointer-events-none absolute left-1 top-0 rounded-full px-2.5 py-1 text-xs font-semibold ${soldOut ? "bg-ink text-paper" : "bg-accent text-ink"}`}>{soldOut ? "Sold out" : "Sale"}</span>
        )}
      </div>

      <h3 className="mt-4 line-clamp-2 text-balance text-sm font-medium leading-snug text-ink">{product.name}</h3>
      <div className="mt-1.5 flex items-center justify-center gap-2">
        <p className="text-left text-sm leading-tight">
          <span className="block font-semibold tabular-nums text-ink">{formatMoney(product.priceMinor, product.currency)}</span>
          {onSale && <span className="block text-xs tabular-nums text-ink-soft line-through">{formatMoney(product.compareAtMinor!, product.currency)}</span>}
        </p>
        {!soldOut && (
          <button
            type="button"
            onClick={() => { if (artRef.current) onAdd(product, artRef.current); }}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") onReady(true); }}
            onPointerLeave={() => onReady(false)}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onReady(true); }}
            onBlur={() => onReady(false)}
            aria-label={`Add ${product.name} to bag`}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-card transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <Plus className="h-5 w-5" />
          </button>
        )}
      </div>
    </article>
  );
}
