"use client";

import { useEffect, type RefObject } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { ShoppingBasket, Minus, Plus, Trash2, ChevronDown } from "lucide-react";
import { PhotoPlaceholder } from "@/components/store/photo-placeholder";
import { formatMoney } from "@/lib/pricing/money";
import { basketCount, basketLines, basketSubtotalMinor, isEmpty, type Basket } from "@/lib/play/basket";

export interface Basket3DProps {
  dropRef: RefObject<HTMLDivElement | null>;
  basket: Basket;
  currency: string;
  cartEnabled: boolean;
  reduced: boolean;
  pulseKey: number;
  over: boolean;
  expanded: boolean;
  onToggle: () => void;
  onInc: (variantId: string) => void;
  onDec: (variantId: string) => void;
  onRemove: (variantId: string) => void;
}

export function Basket3D({
  dropRef, basket, currency, cartEnabled, reduced, pulseKey, over, expanded,
  onToggle, onInc, onDec, onRemove,
}: Basket3DProps) {
  const controls = useAnimationControls();
  const count = basketCount(basket);
  const subtotal = basketSubtotalMinor(basket);
  const lines = basketLines(basket);
  const empty = isEmpty(basket);

  useEffect(() => {
    if (pulseKey > 0 && !reduced) {
      void controls.start({ scale: [1, 1.12, 1], transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } });
    }
  }, [pulseKey, reduced, controls]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-end sm:pr-6">
      <div className="pointer-events-auto w-full max-w-sm" style={{ perspective: 1000 }}>
        {/* contents panel */}
        <AnimatePresence>
          {expanded && !empty && (
            <motion.div
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="mb-3 max-h-[46vh] overflow-y-auto rounded-3xl border border-line bg-paper/95 p-4 shadow-lift backdrop-blur"
            >
              <ul className="space-y-3">
                <AnimatePresence initial={false}>
                  {lines.map((l) => (
                    <motion.li
                      key={l.variantId}
                      layout={!reduced}
                      initial={reduced ? false : { opacity: 0, height: 0 }}
                      animate={reduced ? {} : { opacity: 1, height: "auto" }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      className="flex gap-3"
                    >
                      <span
                        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-paper-2 bg-cover bg-center"
                        style={l.imageUrl ? { backgroundImage: `url(${l.imageUrl})` } : undefined}
                        aria-hidden
                      >
                        {!l.imageUrl && <PhotoPlaceholder compact />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium text-ink">{l.name}</p>
                        {l.variantName && <p className="text-xs text-ink-soft">{l.variantName}</p>}
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="flex items-center rounded-full border border-line">
                            <button onClick={() => onDec(l.variantId)} aria-label={`Decrease ${l.name}`} className="grid h-7 w-7 place-items-center text-ink hover:text-accent"><Minus className="h-3.5 w-3.5" /></button>
                            <span className="w-6 text-center text-sm" aria-live="polite">{l.quantity}</span>
                            <button
                              onClick={() => onInc(l.variantId)}
                              disabled={l.available != null && l.quantity >= l.available}
                              aria-label={`Increase ${l.name}`}
                              className="grid h-7 w-7 place-items-center text-ink hover:text-accent disabled:opacity-40"
                            ><Plus className="h-3.5 w-3.5" /></button>
                          </div>
                          <button onClick={() => onRemove(l.variantId)} aria-label={`Remove ${l.name}`} className="text-ink-soft hover:text-accent"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-ink">{formatMoney(l.unitPriceMinor * l.quantity, l.currency || currency)}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* basket shell = the drop target */}
        <motion.div
          ref={dropRef}
          data-testid="play-basket"
          animate={controls}
          className={`rounded-3xl border bg-paper p-4 shadow-lift transition-colors ${over ? "border-accent ring-2 ring-accent/40" : "border-line"}`}
          style={{ transformStyle: "preserve-3d" }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={expanded}
              aria-label={expanded ? "Hide basket contents" : "Show basket contents"}
              disabled={empty}
              className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-paper shadow-card disabled:opacity-70"
            >
              <ShoppingBasket className="h-6 w-6" />
              {count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">{count}</span>
              )}
            </button>

            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-semibold text-ink">
                {empty ? "Your basket" : `${count} item${count === 1 ? "" : "s"}`}
              </p>
              <p className="text-xs text-ink-soft">
                {empty ? "Drag a product here — or tap +" : formatMoney(subtotal, currency)}
                {!cartEnabled && !empty && <span className="ml-1 text-ink-soft/80">· preview, not saved</span>}
              </p>
            </div>

            {!empty && (
              <button type="button" onClick={onToggle} aria-hidden tabIndex={-1} className="hidden shrink-0 text-ink-soft sm:block">
                <ChevronDown className={`h-5 w-5 transition-transform ${expanded ? "" : "rotate-180"}`} />
              </button>
            )}
          </div>

          {!empty && (
            cartEnabled ? (
              <Link
                href="/checkout"
                className="mt-3 block rounded-full bg-ink px-4 py-2.5 text-center text-sm font-semibold text-paper transition-colors hover:bg-accent"
              >
                Checkout · {formatMoney(subtotal, currency)}
              </Link>
            ) : (
              <p className="mt-3 rounded-xl bg-paper-2 px-3 py-2 text-center text-xs text-ink-soft">
                Preview mode — connect the store to check out for real.
              </p>
            )
          )}
        </motion.div>
      </div>
    </div>
  );
}
