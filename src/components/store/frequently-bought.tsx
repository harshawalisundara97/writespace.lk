"use client";

// CUST-03 — PDP "Frequently bought together" block: current product + companions, each with a
// checkbox (all ticked), running total, and one "add all" button (cart.addMany via BundleAdd).

import { Fragment, useId, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useI18n } from "@/components/i18n/i18n-provider";
import { BundleAdd } from "@/components/store/bundle-add";
import { PhotoPlaceholder } from "@/components/store/photo-placeholder";
import { formatMoney } from "@/lib/pricing/money";
import { cn } from "@/lib/utils";

export interface FbtItem {
  productId: string; slug: string; name: string;
  variantId: string; variantName: string | null;
  price_minor: number; currency: string; imageUrl: string | null;
}

export function FrequentlyBoughtTogether({
  current, companions, source, className,
}: { current: FbtItem; companions: FbtItem[]; source: "together" | "related"; className?: string }) {
  const { t } = useI18n();
  const titleId = useId();
  const items = [current, ...companions];
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  if (!companions.length) return null;

  const selected = items.filter((i) => !unchecked.has(i.productId));
  const total = selected.reduce((n, i) => n + i.price_minor, 0);
  const toggle = (id: string) => setUnchecked((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <section aria-labelledby={titleId} data-fbt={source} className={className}>
      <h2 id={titleId} className="mb-6 font-display text-2xl font-semibold text-ink sm:text-3xl">
        {t(source === "together" ? "fbt.title" : "fbt.related")}
      </h2>
      <div className="grid gap-6 rounded-2xl border border-line p-4 sm:p-6 lg:grid-cols-[1fr_17rem] lg:items-center">
        <ul className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          {items.map((it, idx) => {
            const isCurrent = idx === 0;
            const checked = !unchecked.has(it.productId);
            return (
              <Fragment key={it.productId}>
              {idx > 0 && <li aria-hidden className="hidden items-center sm:flex"><Plus className="h-4 w-4 text-ink-soft" /></li>}
              <li className="flex min-w-0 sm:flex-1">
                <label className={cn("flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl border p-2 transition-colors sm:flex-col sm:items-stretch",
                  checked ? "border-accent/40 bg-paper-2/60" : "border-line opacity-60")}>
                  <div className="flex items-center gap-3 sm:justify-between">
                    <input
                      type="checkbox" checked={checked} onChange={() => toggle(it.productId)}
                      className="h-4 w-4 shrink-0 accent-accent"
                      aria-label={it.name}
                    />
                    <div
                      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-paper-2 bg-cover bg-center sm:h-auto sm:w-full sm:aspect-square"
                      style={it.imageUrl ? { backgroundImage: `url(${it.imageUrl})` } : undefined}
                      role="img" aria-label={it.imageUrl ? it.name : `${it.name} — photo coming soon`}
                    >
                      {!it.imageUrl && <PhotoPlaceholder compact />}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    {isCurrent && <p className="text-xs font-medium uppercase tracking-wide text-accent">{t("fbt.thisItem")}</p>}
                    {isCurrent
                      ? <p className="line-clamp-2 text-sm font-medium text-ink">{it.name}</p>
                      : <Link href={`/products/${it.slug}`} className="line-clamp-2 text-sm font-medium text-ink hover:text-accent">{it.name}</Link>}
                    {it.variantName && <p className="truncate text-xs text-ink-soft">{it.variantName}</p>}
                    <p className="mt-0.5 text-sm font-semibold text-ink">{formatMoney(it.price_minor, it.currency)}</p>
                  </div>
                </label>
              </li>
              </Fragment>
            );
          })}
        </ul>
        <div className="space-y-3">
          <p className="flex items-baseline justify-between gap-2 text-sm text-ink-soft">
            <span>{t("fbt.total", { count: String(selected.length) })}</span>
            <span className="text-lg font-semibold text-ink">{formatMoney(total, current.currency)}</span>
          </p>
          <BundleAdd
            items={selected.map((i) => ({ variantId: i.variantId, quantity: 1 }))}
            label={selected.length === items.length ? t("fbt.addAll") : t("fbt.addSelected", { count: String(selected.length) })}
          />
        </div>
      </div>
    </section>
  );
}
