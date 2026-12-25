"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronUp, Minus, Plus, Trash2 } from "lucide-react";
import { ItemArt } from "@/components/play/item-art";
import { basketCount, basketLines, basketSubtotalMinor, type Basket } from "@/lib/play/basket";
import { formatMoney } from "@/lib/pricing/money";

export interface BagSummaryProps {
  basket: Basket;
  currency: string;
  cartEnabled: boolean;
  reduced: boolean;
  /** Short message in place of the hint, e.g. when stock runs out. */
  note: string | null;
  onInc: (variantId: string) => void;
  onDec: (variantId: string) => void;
  onRemove: (variantId: string) => void;
}

const step = "grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-paper-2 disabled:opacity-40";

/** Count, total, contents list and checkout, attached under the tote. */
export function BagSummary({ basket, currency, cartEnabled, reduced, note, onInc, onDec, onRemove }: BagSummaryProps) {
  const [wantsOpen, setWantsOpen] = useState(false);
  const count = basketCount(basket);
  const total = formatMoney(basketSubtotalMinor(basket), currency);
  const empty = count === 0;
  const expanded = wantsOpen && !empty;

  return (
    <div data-testid="play-bag" className="pointer-events-auto relative w-full max-w-sm rounded-[1.75rem] bg-white p-2 shadow-lift">
      <AnimatePresence>
        {expanded && (
          <motion.div
            id="play-bag-contents"
            initial={{ opacity: 0, y: reduced ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 14 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 bottom-full z-20 mb-2 max-h-[44svh] overflow-y-auto overscroll-contain rounded-3xl bg-white p-4 shadow-lift"
          >
            <ul className="divide-y divide-line">
              {basketLines(basket).map((l) => (
                <li key={l.variantId} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <span aria-hidden className="flex h-16 w-12 shrink-0 items-center justify-center"><ItemArt name={l.name} imageUrl={l.imageUrl} named /></span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-ink">{l.name}</p>
                    {l.variantName && <p className="line-clamp-1 text-xs text-ink-soft">{l.variantName}</p>}
                    <div className="-ml-3 flex items-center">
                      <button type="button" onClick={() => onDec(l.variantId)} aria-label={`Decrease ${l.name}`} className={step}><Minus className="h-4 w-4" /></button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums" data-testid="line-quantity">{l.quantity}</span>
                      <button type="button" onClick={() => onInc(l.variantId)} disabled={l.available != null && l.quantity >= l.available} aria-label={`Increase ${l.name}`} className={step}><Plus className="h-4 w-4" /></button>
                      <button type="button" onClick={() => onRemove(l.variantId)} aria-label={`Remove ${l.name}`} className={`${step} text-ink-soft`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-ink">{formatMoney(l.unitPriceMinor * l.quantity, l.currency)}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-h-12 items-center gap-2 pl-4">
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-semibold text-ink">
            {empty ? "Your bag is empty" : <>{count} item{count === 1 ? "" : "s"} · <span data-testid="bag-total" className="tabular-nums">{total}</span></>}
          </p>
          {(note || empty || !cartEnabled) && (
            <p className="mt-0.5 text-xs text-ink-soft">{note ?? (empty ? "Drag something in, or press +" : "Preview only, nothing is saved")}</p>
          )}
        </div>
        {!empty && (
          <button
            type="button"
            onClick={() => setWantsOpen((v) => !v)}
            aria-expanded={expanded}
            aria-controls="play-bag-contents"
            aria-label={expanded ? "Hide bag contents" : "Show bag contents"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink hover:bg-paper-2"
          >
            <ChevronUp className={`h-5 w-5 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
        )}
        {!empty && cartEnabled && (
          <Link href="/checkout" className="grid h-12 shrink-0 place-items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-brand">Checkout</Link>
        )}
      </div>
    </div>
  );
}
