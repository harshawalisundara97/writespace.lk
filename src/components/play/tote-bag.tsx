"use client";

import { useEffect, useRef, type RefObject } from "react";
import { AnimatePresence, motion, useAnimationControls, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { ItemArt } from "@/components/play/item-art";
import type { BasketItem } from "@/lib/play/basket";
import { fillLevel, fullness, PACKED_H, packItems, TOTE_H, TOTE_W, toteShape } from "@/lib/play/tote";

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const SPRING = { stiffness: 240, damping: 20, mass: 0.7 };

export interface ToteBagProps {
  bagRef: RefObject<HTMLDivElement | null>;
  lines: BasketItem[];
  count: number;
  /** How open the bag should be, 0–1. */
  open: MotionValue<number>;
  near: boolean;
  reduced: boolean;
  /** Seconds a new item waits before dropping in, while it flies to the bag. */
  dropDelay: number;
  /** Bumped on every change; positive = something went in, negative = came out. */
  bump: number;
  onTakeOut: (variantId: string) => void;
}

/** The bag: opens when something is near, bulges as it fills, and shows what's inside. */
export function ToteBag({ bagRef, lines, count, open, near, reduced, dropDelay, bump, onTakeOut }: ToteBagProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const squash = useAnimationControls();
  const fill = useMotionValue(fullness(count));
  const openSpring = useSpring(open, SPRING);
  const fillSpring = useSpring(fill, { stiffness: 120, damping: 14 });
  const shape = useTransform(() => toteShape((reduced ? open : openSpring).get(), (reduced ? fill : fillSpring).get()));
  const lining = useTransform(shape, (s) => s.lining);
  const front = useTransform(shape, (s) => s.front);
  const hem = useTransform(shape, (s) => s.hem);
  const backHandle = useTransform(shape, (s) => s.backHandle);
  const frontHandle = useTransform(shape, (s) => s.frontHandle);
  const foldLeft = useTransform(shape, (s) => s.foldLeft);
  const foldRight = useTransform(shape, (s) => s.foldRight);

  useEffect(() => { fill.set(fullness(count)); }, [count, fill]);

  // The bag takes the weight of what lands in it, and springs up when it's lighter.
  useEffect(() => {
    if (bump === 0 || reduced) return;
    void squash.start(bump > 0
      ? { scaleY: [1, 0.945, 1.02, 1], scaleX: [1, 1.035, 0.99, 1], transition: { duration: 0.5, delay: dropDelay + 0.16, ease: "easeOut" } }
      : { scaleY: [1, 1.035, 0.99, 1], scaleX: [1, 0.98, 1.005, 1], transition: { duration: 0.45, ease: "easeOut" } });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one reaction per change to the bag
  }, [bump]);

  return (
    <div
      ref={bagRef}
      data-testid="play-tote"
      data-near={near}
      data-fill={fillLevel(count)}
      className="pointer-events-auto relative w-[clamp(136px,22svh,216px)] lg:w-[clamp(210px,37svh,330px)]"
      style={{ aspectRatio: `${TOTE_W} / ${TOTE_H}` }}
    >
      <div aria-hidden className="absolute inset-x-0 bottom-[1%] h-[7%] rounded-[50%] bg-ink/25 blur-md" />
      <motion.div animate={squash} className="absolute inset-0" style={{ transformOrigin: "50% 97%" }}>
        <svg aria-hidden viewBox={`0 0 ${TOTE_W} ${TOTE_H}`} className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id="tote-lining" x2="0" y2="1">
              <stop stopColor="#ff8a73" /><stop offset=".55" stopColor="#ef5a46" /><stop offset="1" stopColor="#8f2a22" />
            </linearGradient>
          </defs>
          <motion.path d={backHandle} fill="none" stroke="#1f1e47" strokeWidth="11" strokeLinecap="round" />
          <motion.path d={lining} fill="url(#tote-lining)" />
        </svg>

        <ul ref={listRef} tabIndex={-1} aria-label="In your bag" className="absolute inset-0 focus:outline-none">
          <AnimatePresence>
            {packItems(lines).map(({ key, item, x, top, rotate, z }) => (
              <motion.li
                key={key}
                data-testid="packed-item"
                className="absolute"
                style={{ height: pct(PACKED_H, TOTE_H), width: "29%", x: "-50%", zIndex: z, transformOrigin: "50% 100%" }}
                initial={reduced
                  ? { opacity: 0, left: pct(x, TOTE_W), top: pct(top, TOTE_H), rotate }
                  : { opacity: 0, y: "-72%", left: pct(x, TOTE_W), top: pct(top, TOTE_H), rotate: 0 }}
                animate={{
                  opacity: 1, y: "0%", left: pct(x, TOTE_W), top: pct(top, TOTE_H), rotate,
                  transition: reduced ? { duration: 0.2 } : {
                    type: "spring", stiffness: 260, damping: 19, delay: dropDelay,
                    opacity: { duration: 0.01, delay: dropDelay },
                  },
                }}
                exit={reduced
                  ? { opacity: 0, transition: { duration: 0.2 } }
                  : { y: "-95%", rotate: rotate * 2.5, opacity: 0, transition: { duration: 0.38, ease: [0.3, 0, 0.2, 1], opacity: { delay: 0.2, duration: 0.18 } } }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    // Keyboard: this button is about to go, so keep focus at the bag.
                    if (e.detail === 0 && item.quantity === 1) listRef.current?.focus({ preventScroll: true });
                    onTakeOut(item.variantId);
                  }}
                  aria-label={`Take one ${item.name} out of the bag`}
                  title={`Take out ${item.name}`}
                  className="flex h-full w-full cursor-pointer items-start justify-center rounded-lg focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <ItemArt name={item.name} imageUrl={item.imageUrl} named className="object-top" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <svg aria-hidden viewBox={`0 0 ${TOTE_W} ${TOTE_H}`} className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
          <defs>
            <linearGradient id="tote-front" x1=".1" x2=".55" y2="1">
              <stop stopColor="#5553ad" /><stop offset=".5" stopColor="#3f3e86" /><stop offset="1" stopColor="#2a2960" />
            </linearGradient>
            <pattern id="tote-weave" width="4" height="4" patternUnits="userSpaceOnUse">
              <path d="M0 1h2M2 3h2" stroke="#fff" strokeOpacity=".075" /><path d="M1 2v2M3 0v2" stroke="#000" strokeOpacity=".08" />
            </pattern>
          </defs>
          <motion.path d={front} fill="url(#tote-front)" />
          <motion.path d={front} fill="url(#tote-weave)" />
          <motion.path d={foldLeft} fill="none" stroke="#17163a" strokeOpacity=".22" strokeWidth="7" strokeLinecap="round" />
          <motion.path d={foldRight} fill="none" stroke="#17163a" strokeOpacity=".22" strokeWidth="7" strokeLinecap="round" />
          <motion.path d={hem} fill="none" stroke="#a9a7e6" strokeOpacity=".75" strokeWidth="1.6" strokeDasharray="5 4" />
          <motion.path d={frontHandle} fill="none" stroke="#24235a" strokeWidth="13" strokeLinecap="round" />
          <motion.path d={frontHandle} fill="none" stroke="#5a58b4" strokeWidth="10" strokeLinecap="round" />
          <text x="160" y="264" textAnchor="middle" fontSize="25" fontWeight="600" fill="#fff" style={{ fontFamily: "var(--font-display)" }}>
            WriteSpace<tspan fill="#ff8a73">.lk</tspan>
          </text>
        </svg>
      </motion.div>
    </div>
  );
}
