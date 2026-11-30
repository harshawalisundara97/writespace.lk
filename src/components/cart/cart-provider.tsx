"use client";

import { createContext, useCallback, useContext, useEffect, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { addToCart as addToCartAction, addManyToCart as addManyToCartAction, getCartCount } from "@/lib/cart/actions";

interface Point { x: number; y: number }
interface Flight { id: number; from: Point; to: Point }

interface CartCtx {
  count: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  adding: boolean;
  add: (variantId: string, qty?: number, opts?: { open?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  addMany: (items: { variantId: string; quantity: number }[], opts?: { open?: boolean }) => Promise<{ ok: boolean; error?: string; added?: number; skipped?: number }>;
  fly: (from: Point) => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<CartCtx | null>(null);
let seq = 0;

export function CartProvider({ children, initialCount, cartEnabled = true }: { children: ReactNode; initialCount: number; cartEnabled?: boolean }) {
  const [count, setCount] = useState(initialCount);
  // Shown when a single-item add fails (e.g. preview/demo mode has no cart).
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);
  const [isOpen, setOpen] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [pending, startTransition] = useTransition();

  const refresh = useCallback(async () => {
    setCount(await getCartCount());
  }, []);

  const fly = useCallback((from: Point) => {
    // No "added" animation when the cart can't take items (demo mode).
    if (!cartEnabled || typeof document === "undefined") return;
    const target = document.querySelector("[data-cart-icon]")?.getBoundingClientRect();
    if (!target) return;
    const to = { x: target.left + target.width / 2, y: target.top + target.height / 2 };
    const id = ++seq;
    setFlights((f) => [...f, { id, from, to }]);
    setTimeout(() => setFlights((f) => f.filter((x) => x.id !== id)), 750);
  }, [cartEnabled]);

  const add = useCallback(async (variantId: string, qty = 1, opts?: { open?: boolean }) => {
    const res = await addToCartAction(variantId, qty);
    if (res.ok) {
      if (typeof res.count === "number") setCount(res.count);
      if (opts?.open ?? true) setOpen(true);
    } else {
      setNotice(cartEnabled ? res.error ?? "Could not add to cart" : "Preview only: the cart isn't switched on yet, so nothing was added.");
    }
    return res;
  }, [cartEnabled]);

  const addMany = useCallback(async (items: { variantId: string; quantity: number }[], opts?: { open?: boolean }) => {
    const res = await addManyToCartAction(items);
    if (res.ok) {
      if (typeof res.count === "number") setCount(res.count);
      if (opts?.open ?? true) setOpen(true);
    }
    return res;
  }, []);

  return (
    <Ctx.Provider
      value={{
        count, isOpen,
        open: () => setOpen(true),
        close: () => setOpen(false),
        adding: pending,
        add: (v, q, o) => new Promise((resolve) => startTransition(async () => resolve(await add(v, q, o)))),
        addMany: (items, o) => new Promise((resolve) => startTransition(async () => resolve(await addMany(items, o)))),
        fly,
        refresh,
      }}
    >
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <AnimatePresence>
          {notice && (
            <motion.p
              key={notice}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
              className="pointer-events-auto max-w-md rounded-xl bg-ink px-4 py-3 text-sm text-paper shadow-lift"
            >
              {notice}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {/* fly-to-cart dots */}
      <div className="pointer-events-none fixed inset-0 z-[70]">
        <AnimatePresence>
          {flights.map((f) => (
            <motion.span
              key={f.id}
              initial={{ x: f.from.x - 8, y: f.from.y - 8, scale: 1, opacity: 1 }}
              animate={{ x: f.to.x - 8, y: f.to.y - 8, scale: 0.3, opacity: 0.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
              className="absolute left-0 top-0 h-4 w-4 rounded-full bg-accent shadow-lift"
            />
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
