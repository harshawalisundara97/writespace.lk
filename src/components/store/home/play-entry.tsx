import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { isPlayEnabled } from "@/lib/env";

// WS-001: the single homepage entry point into the interactive /play route.
// Renders nothing unless the feature flag is on, so the homepage is otherwise
// unchanged.
export function PlayEntry() {
  if (!isPlayEnabled()) return null;
  return (
    <section className="ws-container mt-16">
      <Link
        href="/play"
        className="group relative block overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-brand to-accent p-8 text-paper shadow-card transition-transform duration-200 hover:-translate-y-0.5 sm:p-10"
      >
        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
            <Sparkles className="h-3.5 w-3.5" /> New · Playground
          </span>
          <h2 className="mt-4 font-display text-2xl font-semibold sm:text-3xl">
            Drag-and-drop your way to a full basket
          </h2>
          <p className="mt-2 text-sm text-paper/90 sm:text-base">
            A playful new way to shop — grab products and drop them into your basket. Same cart, same checkout.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
            Try the playground
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </section>
  );
}
