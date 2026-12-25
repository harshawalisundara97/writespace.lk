"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { BagSummary } from "@/components/play/bag-summary";
import { ItemArt } from "@/components/play/item-art";
import { ProductObject } from "@/components/play/product-object";
import { ToteBag } from "@/components/play/tote-bag";
import { HOLD, mouthOf, poseTransform, shelfPose, useCarry, type Carried, type Pose } from "@/components/play/use-carry";
import { getCartLines, updateCartItem } from "@/lib/cart/actions";
import { addItem, basketCount, basketLines, fromCart, setQuantity, type Basket, type BasketItem } from "@/lib/play/basket";
import { createCartSync } from "@/lib/play/cart-sync";
import type { StageProduct } from "@/lib/play/stage";
import { PACKED_H, TOTE_H } from "@/lib/play/tote";
import type { CartLine } from "@/lib/types";

/** A loose product travelling on its own: into the bag, or back to the shelf. */
interface Flight { id: number; product: StageProduct; height: number; from: Pose; to: Pose; back: boolean; seconds: number }

const TAP_FLIGHT = 0.5;
const DROP_FLIGHT = 0.2;

// Desktop: two columns of products either side of the tote.
const COLUMNS = ["lg:col-start-1", "lg:col-start-2 lg:mt-20", "lg:col-start-4 lg:mt-20", "lg:col-start-5"];

function toBasketItem(p: StageProduct): Omit<BasketItem, "quantity"> {
  return {
    variantId: p.variantId, productId: p.id, slug: p.slug, name: p.name,
    variantName: p.variantName, unitPriceMinor: p.priceMinor, currency: p.currency,
    imageUrl: p.imageUrl, available: p.available,
  };
}

export function PlayExperience({ products, cartLines, cartEnabled }: {
  products: StageProduct[]; cartLines: CartLine[]; cartEnabled: boolean;
}) {
  const cart = useCart();
  const reduced = !!useReducedMotion();
  const bagRef = useRef<HTMLDivElement>(null);
  const flightId = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [basket, setBasket] = useState<Basket>(() => fromCart(cartLines));
  const [sync] = useState(() => createCartSync(getCartLines, (lines) => setBasket((b) => fromCart(lines, b))));
  const [flights, setFlights] = useState<Flight[]>([]);
  const [near, setNear] = useState(false);
  const [bump, setBump] = useState(0);
  const [dropDelay, setDropDelay] = useState(0);
  const [announce, setAnnounce] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const open = useMotionValue(0);

  const lines = basketLines(basket);
  const currency = products[0]?.currency ?? "LKR";

  useEffect(() => () => { if (settle.current) clearTimeout(settle.current); }, []);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(t);
  }, [note]);

  // The cart drawer can change the same cart; follow it.
  const seenCount = useRef(cart.count);
  useEffect(() => {
    if (!cartEnabled || seenCount.current === cart.count) return;
    seenCount.current = cart.count;
    void sync.pull();
  }, [cart.count, cartEnabled, sync]);

  /** Open the bag fully for a moment, then let it close. */
  const openFor = useCallback((seconds: number) => {
    if (settle.current) clearTimeout(settle.current);
    open.set(1);
    settle.current = setTimeout(() => { settle.current = null; open.set(0); }, seconds * 1000);
  }, [open]);

  const send = useCallback((product: StageProduct, from: Pose, to: Pose, height: number, seconds: number, back = false) => {
    if (reduced) return;
    const id = ++flightId.current;
    setFlights((f) => [...f, { id, product, height, from, to, back, seconds }]);
  }, [reduced]);

  const add = useCallback((product: StageProduct, from: Pose, height: number, seconds: number): boolean => {
    const have = basket[product.variantId]?.quantity ?? 0;
    if (product.available != null && have >= product.available) {
      const text = `That's all the stock we have of ${product.name}.`;
      setNote(text);
      setAnnounce(text);
      return false;
    }
    const bag = bagRef.current;
    if (bag) {
      const mouth = mouthOf(bag);
      const packed = (bag.clientHeight * PACKED_H) / TOTE_H;
      // Ends standing just above the opening; the packed item takes over from there.
      send(product, from, { x: mouth.x, y: mouth.y - packed * (0.92 - HOLD), angle: 0, scale: packed / height }, height, seconds);
    }
    openFor(reduced ? 0.7 : seconds + 0.45);
    setDropDelay(reduced ? 0 : seconds);
    setBasket((b) => addItem(b, toBasketItem(product), 1));
    setBump((n) => Math.abs(n) + 1);
    setNote(null);
    setAnnounce(`Added ${product.name} to your bag.`);
    if (cartEnabled) void sync.push(() => cart.add(product.variantId, 1, { open: false }));
    return true;
  }, [basket, cart, cartEnabled, openFor, reduced, send, sync]);

  const changeQuantity = useCallback((variantId: string, quantity: number) => {
    const line = basket[variantId];
    if (!line || (line.available != null && quantity > line.available)) return;
    const grew = quantity > line.quantity;
    setDropDelay(0);
    setBasket((b) => setQuantity(b, variantId, quantity));
    setBump((n) => (grew ? 1 : -1) * (Math.abs(n) + 1));
    openFor(0.45);
    setAnnounce(quantity <= 0 ? `Removed ${line.name} from your bag.` : `${quantity} of ${line.name} in your bag.`);
    if (cartEnabled) {
      void sync.push(async () => {
        const res = await updateCartItem(variantId, quantity);
        if (!res.ok) setNote("The cart couldn't be changed. Please try again.");
        await cart.refresh();
      });
    }
  }, [basket, cart, cartEnabled, openFor, sync]);

  const onNear = useCallback((n: number | null) => {
    setNear((n ?? 0) > 0.3);
    if (settle.current) return;
    open.set(n ? 0.15 + n * 0.85 : 0);
  }, [open]);

  const onDrop = useCallback((c: Carried, pose: Pose, inBag: boolean) => {
    if (inBag && add(c.product, pose, c.height, DROP_FLIGHT)) return;
    const { pose: home } = shelfPose(c.art);
    send(c.product, pose, home, c.height, 0.36, true);
  }, [add, send]);

  const { ghostRef, carried, lift } = useCarry({ bagRef, reduced, onNear, onDrop });

  const onReady = useCallback((ready: boolean) => {
    if (!settle.current) open.set(ready ? 0.35 : 0);
  }, [open]);

  const tapAdd = useCallback((product: StageProduct, art: HTMLElement) => {
    const { pose, height } = shelfPose(art);
    add(product, pose, height, TAP_FLIGHT);
  }, [add]);

  return (
    <div className="relative bg-[#d5d1ec]">
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      <section className="ws-container pt-6 sm:pt-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to the shop
        </Link>
        <div className="mt-2 lg:text-center">
          <h1 className="text-balance font-display text-4xl font-semibold tracking-tight text-ink sm:text-6xl">Pack your bag</h1>
          <p className="mt-3 max-w-[46ch] text-ink-soft lg:mx-auto">
            <span className="pointer-coarse:hidden">Drag anything into the tote, or press +.</span>
            <span className="hidden pointer-coarse:inline">Press and hold to pick something up, or tap +.</span>{" "}
            Same cart and checkout as the rest of the shop.
          </p>
        </div>
      </section>

      <section aria-label="Products you can add" className="ws-container relative pt-8 lg:pt-6">
        {products.length === 0 ? (
          <p className="rounded-3xl bg-white p-8 text-center text-ink-soft">
            Nothing to pack just now. <Link href="/products" className="text-ink underline">Browse the shop</Link>.
          </p>
        ) : (
          <div className="lg:grid lg:grid-cols-[1fr_1fr_384px_1fr_1fr] lg:gap-x-6 lg:pb-16">
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:contents">
              {products.map((p, i) => (
                <div key={p.id} className={`min-w-0 lg:mb-12 ${COLUMNS[i % 4]}`}>
                  <ProductObject
                    product={p}
                    lifted={carried?.product.id === p.id || flights.some((f) => f.back && f.product.id === p.id)}
                    onLift={lift}
                    onAdd={tapAdd}
                    onReady={onReady}
                  />
                </div>
              ))}
            </div>

            {/* Stays in reach: bottom of the screen on phones, beside the shelf on desktop. */}
            <div
              className="pointer-events-none sticky bottom-0 z-30 -mx-5 mt-6 lg:top-20 lg:bottom-auto lg:col-start-3 lg:row-start-1 lg:mx-0 lg:mt-0 lg:self-start"
              style={{ gridRowEnd: `span ${Math.ceil(products.length / 4)}` }}
            >
              <div className="relative flex flex-col items-center gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:gap-4 lg:px-0 lg:pb-0">
                {/* the counter the tote stands on; products scroll behind it */}
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-[62%] rounded-t-[1.75rem] bg-[#bdb7e0] shadow-[0_-10px_24px_-12px_rgba(28,26,46,.3)] lg:hidden" />
                <ToteBag
                  bagRef={bagRef} lines={lines} count={basketCount(basket)} open={open} near={near}
                  reduced={reduced} dropDelay={dropDelay} bump={bump}
                  onTakeOut={(id) => changeQuantity(id, (basket[id]?.quantity ?? 1) - 1)}
                />
                <BagSummary
                  basket={basket} currency={currency} cartEnabled={cartEnabled} reduced={reduced} note={note}
                  onInc={(id) => changeQuantity(id, (basket[id]?.quantity ?? 0) + 1)}
                  onDec={(id) => changeQuantity(id, (basket[id]?.quantity ?? 0) - 1)}
                  onRemove={(id) => changeQuantity(id, 0)}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* the product in hand, then products travelling on their own */}
      {carried && (
        <div
          ref={ghostRef}
          data-testid="carried-item"
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-[60] will-change-transform"
          style={{ height: carried.height, transformOrigin: `50% ${HOLD * 100}%`, transform: poseTransform(carried.from) }}
        >
          <ItemArt name={carried.product.name} imageUrl={carried.product.imageUrl} className="max-w-none drop-shadow-[0_22px_16px_rgba(28,26,46,.35)]" />
        </div>
      )}
      {flights.map((f) => {
        const lift = f.back ? 0 : Math.min(90, Math.abs(f.to.y - f.from.y) * 0.25 + 30);
        return (
          <motion.div
            key={f.id}
            aria-hidden
            className="pointer-events-none fixed left-0 top-0 z-[60] will-change-transform"
            style={{ height: f.height, transformOrigin: `50% ${HOLD * 100}%` }}
            transformTemplate={({ x, y, rotate, scale }) => `translate3d(${x},${y},0) translate(-50%,-${HOLD * 100}%) rotate(${rotate}) scale(${scale})`}
            initial={{ x: f.from.x, y: f.from.y, rotate: f.from.angle, scale: f.from.scale }}
            animate={{
              x: f.to.x,
              y: f.seconds === TAP_FLIGHT ? [f.from.y, Math.min(f.from.y, f.to.y) - lift, f.to.y] : f.to.y,
              rotate: f.to.angle,
              scale: f.to.scale,
            }}
            transition={{ duration: f.seconds, ease: f.back ? [0.2, 1.1, 0.4, 1] : [0.45, 0, 0.55, 1] }}
            onAnimationComplete={() => setFlights((all) => all.filter((x) => x.id !== f.id))}
          >
            <ItemArt name={f.product.name} imageUrl={f.product.imageUrl} className="max-w-none" />
          </motion.div>
        );
      })}
    </div>
  );
}
