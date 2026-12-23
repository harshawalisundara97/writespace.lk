"use client";

import { useEffect, useState, type ReactNode } from "react";

function remaining(target: number) {
  const ms = Math.max(target - Date.now(), 0);
  if (!ms) return null;
  const h = Math.floor(ms / 3.6e6);
  const m = Math.floor((ms % 3.6e6) / 6e4);
  const s = Math.floor((ms % 6e4) / 1000);
  return { h, m, s };
}

// The whole "Deals of the day" section: heading, timer and products. The page renders
// it only while a timed promotion is running, and it goes when that ends (WS-003).
export function DealsOfTheDay({ endsAt, children }: { endsAt: string; children: ReactNode }) {
  const target = new Date(endsAt).getTime();
  const [t, setT] = useState(() => remaining(target));
  useEffect(() => {
    const id = setInterval(() => setT(remaining(target)), 1000);
    return () => clearInterval(id);
  }, [target]);
  if (!t) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <section className="ws-container mt-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Deals of the day</h2>
          <p className="mt-1 text-sm text-ink-soft">Limited-time prices — grab them before they’re gone.</p>
        </div>
        <div className="flex items-center gap-1.5 font-display text-sm font-semibold tabular-nums">
          {[t.h, t.m, t.s].map((v, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <span suppressHydrationWarning className="rounded-lg bg-ink px-2 py-1 text-paper">{pad(v)}</span>
              {i < 2 && <span className="text-ink-soft">:</span>}
            </span>
          ))}
        </div>
      </div>
      {children}
    </section>
  );
}
