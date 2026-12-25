import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { isPlayEnabled } from "@/lib/env";
import { toteShape } from "@/lib/play/tote";

const TOTE = toteShape(0.75, 0.4);

// WS-001: the single homepage entry point into the interactive /play route.
// Renders nothing unless the feature flag is on, so the homepage is otherwise
// unchanged.
export function PlayEntry() {
  if (!isPlayEnabled()) return null;
  return (
    <section className="ws-container mt-16">
      <Link
        href="/play"
        className="group relative flex min-h-64 items-center overflow-hidden rounded-3xl bg-[#d5d1ec] p-8 text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand sm:p-12"
      >
        <div className="relative z-10 max-w-[58%] sm:max-w-md">
          <h2 className="text-balance font-display text-3xl font-semibold tracking-tight sm:text-4xl">Pack your bag by hand</h2>
          <p className="mt-3 text-sm text-ink-soft sm:text-base">Drag products into the tote and watch it fill. Same cart, same checkout.</p>
          <span className="mt-5 inline-flex items-center gap-2 font-semibold">
            Start packing
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
        <svg
          aria-hidden viewBox="0 0 320 350"
          className="absolute -bottom-8 -right-14 h-64 origin-bottom transition-transform duration-500 ease-out motion-safe:group-hover:-rotate-3 motion-safe:group-hover:scale-105 sm:right-10 sm:h-72"
        >
          <path d={TOTE.backHandle} fill="none" stroke="#1f1e47" strokeWidth="11" strokeLinecap="round" />
          <path d={TOTE.lining} fill="#ef5a46" />
          <path d={TOTE.front} fill="#3f3e86" />
          <path d={TOTE.hem} fill="none" stroke="#a9a7e6" strokeWidth="1.6" strokeDasharray="5 4" />
          <path d={TOTE.frontHandle} fill="none" stroke="#5a58b4" strokeWidth="11" strokeLinecap="round" />
        </svg>
      </Link>
    </section>
  );
}
