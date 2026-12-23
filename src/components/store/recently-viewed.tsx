"use client";

// CUST-02 — client-side "Recently viewed" strip (PDP, home, cart drawer) + PDP tracker.
// Reads localStorage after mount only, so server and first client render match (empty).

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/i18n-provider";
import { PhotoPlaceholder } from "@/components/store/photo-placeholder";
import { formatMoney } from "@/lib/pricing/money";
import { cn } from "@/lib/utils";
import {
  RECENT_EVENT, RECENT_KEY, pushRecent, readRecent, writeRecent, type RecentItem,
} from "@/lib/catalog/recently-viewed";

function storage(): Storage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; }
}

function useRecentlyViewed() {
  const [items, setItems] = useState<RecentItem[]>([]);
  useEffect(() => {
    const sync = () => setItems(readRecent(storage()));
    const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === RECENT_KEY) sync(); };
    sync();
    window.addEventListener(RECENT_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(RECENT_EVENT, sync); window.removeEventListener("storage", onStorage); };
  }, []);
  const clear = useCallback(() => {
    writeRecent(storage(), []);
    window.dispatchEvent(new Event(RECENT_EVENT));
  }, []);
  return { items, clear };
}

/** Records the current product page view. Renders nothing. */
export function TrackRecentlyViewed({ item }: { item: RecentItem }) {
  const { productId, slug, name, brand, price_minor, compare_at_minor, currency, imageUrl } = item;
  useEffect(() => {
    const s = storage();
    writeRecent(s, pushRecent(readRecent(s), { productId, slug, name, brand, price_minor, compare_at_minor, currency, imageUrl }));
    window.dispatchEvent(new Event(RECENT_EVENT));
  }, [productId, slug, name, brand, price_minor, compare_at_minor, currency, imageUrl]);
  return null;
}

/** Horizontal strip of recently viewed products; hidden when there is nothing to show. */
export function RecentlyViewedStrip({
  excludeId, compact = false, onNavigate, className,
}: { excludeId?: string; compact?: boolean; onNavigate?: () => void; className?: string }) {
  const { t } = useI18n();
  const { items, clear } = useRecentlyViewed();
  const titleId = useId();
  const list = excludeId ? items.filter((i) => i.productId !== excludeId) : items;
  if (!list.length) return null;

  return (
    <section aria-labelledby={titleId} data-recently-viewed className={className}>
      <div className={cn("flex items-end justify-between", compact ? "mb-3" : "mb-6")}>
        <h2 id={titleId} className={compact ? "text-sm font-medium" : "font-display text-2xl font-semibold text-ink sm:text-3xl"}>
          {t("recent.title")}
        </h2>
        <button type="button" onClick={clear} className="text-xs text-ink-soft hover:text-accent hover:underline">
          {t("recent.clear")}
        </button>
      </div>
      <ul className={cn("-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2", !compact && "sm:gap-5")}>
        {list.map((it) => {
          const onSale = it.compare_at_minor != null && it.compare_at_minor > it.price_minor;
          return (
            <li key={it.productId} className={cn("shrink-0 snap-start", compact ? "w-28" : "w-36 sm:w-44")}>
              <Link href={`/products/${it.slug}`} onClick={onNavigate} className="group block">
                <div
                  className={cn("relative aspect-[4/5] overflow-hidden border border-line bg-paper-2 bg-cover bg-center transition-transform duration-300 group-hover:-translate-y-0.5", compact ? "rounded-xl" : "rounded-2xl")}
                  style={it.imageUrl ? { backgroundImage: `url(${it.imageUrl})` } : undefined}
                  role="img"
                  aria-label={it.imageUrl ? it.name : `${it.name} — photo coming soon`}
                >
                  {!it.imageUrl && <PhotoPlaceholder compact={compact} />}
                </div>
                <p className={cn("mt-2 line-clamp-1 font-medium text-ink group-hover:text-accent", compact ? "text-xs" : "text-sm")}>{it.name}</p>
                <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-xs">
                  <span className={compact ? "text-ink-soft" : "font-semibold text-ink"}>{formatMoney(it.price_minor, it.currency)}</span>
                  {onSale && !compact && <span className="text-ink-soft line-through">{formatMoney(it.compare_at_minor!, it.currency)}</span>}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
