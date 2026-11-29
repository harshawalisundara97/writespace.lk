"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Hand, MousePointerClick, Sparkles, ArrowLeft } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { updateCartItem, removeCartItem } from "@/lib/cart/actions";
import { addItem, removeItem, setQuantity, type Basket, type BasketItem } from "@/lib/play/basket";
import type { StageProduct } from "@/lib/play/stage";
import { ProductObject } from "@/components/play/product-object";
import { Basket3D } from "@/components/play/basket-3d";

function toBasketItem(p: StageProduct): Omit<BasketItem, "quantity"> {
  return {
    variantId: p.variantId, productId: p.id, slug: p.slug, name: p.name,
    variantName: p.variantName, unitPriceMinor: p.priceMinor, currency: p.currency,
    imageUrl: p.imageUrl, available: p.available,
  };
}

export function PlayExperience({ products, cartEnabled }: { products: StageProduct[]; cartEnabled: boolean }) {
  const cart = useCart();
  const reduced = !!useReducedMotion();
  const basketRef = useRef<HTMLDivElement>(null);

  const [basket, setBasket] = useState<Basket>({});
  const [pulse, setPulse] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [over, setOver] = useState(false);
  const [announce, setAnnounce] = useState("");

  const currency = products[0]?.currency ?? "LKR";

  const handleAdd = useCallback((p: StageProduct, origin: { x: number; y: number }) => {
    const current = basket[p.variantId]?.quantity ?? 0;
    if (p.available != null && current >= p.available) {
      setAnnounce(`${p.name} is at its stock limit.`);
      return;
    }
    setBasket((b) => addItem(b, toBasketItem(p), 1));
    setPulse((x) => x + 1);
    setAnnounce(`Added ${p.name} to your basket.`);
    if (cartEnabled) {
      cart.fly(origin);
      void cart.add(p.variantId, 1, { open: false });
    }
  }, [basket, cartEnabled, cart]);

  const inc = useCallback((variantId: string) => {
    const line = basket[variantId];
    if (!line) return;
    const newQty = line.quantity + 1;
    if (line.available != null && newQty > line.available) return;
    setBasket((b) => setQuantity(b, variantId, newQty));
    if (cartEnabled) void updateCartItem(variantId, newQty).then(() => cart.refresh());
  }, [basket, cartEnabled, cart]);

  const dec = useCallback((variantId: string) => {
    const line = basket[variantId];
    if (!line) return;
    const newQty = line.quantity - 1;
    setBasket((b) => setQuantity(b, variantId, newQty));
    if (cartEnabled) {
      if (newQty <= 0) void removeCartItem(variantId).then(() => cart.refresh());
      else void updateCartItem(variantId, newQty).then(() => cart.refresh());
    }
  }, [basket, cartEnabled, cart]);

  const remove = useCallback((variantId: string) => {
    const name = basket[variantId]?.name;
    setBasket((b) => removeItem(b, variantId));
    if (name) setAnnounce(`Removed ${name} from your basket.`);
    if (cartEnabled) void removeCartItem(variantId).then(() => cart.refresh());
  }, [basket, cartEnabled, cart]);

  const reveal = reduced
    ? {}
    : { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-paper to-paper-2 pb-44">
      {/* polite live region for keyboard / screen-reader users */}
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      {/* intro / scroll story */}
      <section className="ws-container pt-10 sm:pt-16">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to the shop
        </Link>
        <motion.div {...reveal} className="mt-6 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand">
            <Sparkles className="h-3.5 w-3.5" /> Playground
          </span>
          <h1 className="mt-4 font-display text-4xl font-semibold text-ink sm:text-5xl">
            Build your basket, your way
          </h1>
          <p className="mt-3 text-lg text-ink-soft">
            Drag a product into the basket, or tap the <strong>+</strong> to drop it in. Everything you
            collect here goes to the same checkout as the rest of the shop.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-2"><Hand className="h-4 w-4 text-brand" /> Drag to the basket</span>
            <span className="inline-flex items-center gap-2"><MousePointerClick className="h-4 w-4 text-brand" /> Or tap + to add</span>
          </div>
        </motion.div>
      </section>

      {/* product stage */}
      <section className="ws-container mt-12" aria-label="Products you can add">
        {products.length === 0 ? (
          <p className="rounded-2xl border border-line bg-paper p-8 text-center text-ink-soft">
            No products to play with yet. <Link href="/products" className="text-accent underline">Browse the shop</Link>.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <ProductObject
                key={p.id}
                product={p}
                index={i}
                basketRef={basketRef}
                onAdd={handleAdd}
                onDragActiveChange={setOver}
              />
            ))}
          </div>
        )}
      </section>

      <Basket3D
        dropRef={basketRef}
        basket={basket}
        currency={currency}
        cartEnabled={cartEnabled}
        reduced={reduced}
        pulseKey={pulse}
        over={over}
        expanded={expanded}
        onToggle={() => setExpanded((v) => !v)}
        onInc={inc}
        onDec={dec}
        onRemove={remove}
      />
    </div>
  );
}
