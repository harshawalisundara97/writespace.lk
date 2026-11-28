import { notFound } from "next/navigation";
import { localeAlternates } from "@/lib/i18n/seo-server";
import Link from "next/link";
import type { Metadata } from "next";
import { PdpBuy } from "@/components/store/pdp-buy";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductGrid } from "@/components/store/product-grid";
import { SectionHeader } from "@/components/store/section-header";
import { StarRating } from "@/components/store/star-rating";
import { ReviewsSection } from "@/components/store/reviews-section";
import { RecentlyViewedStrip, TrackRecentlyViewed } from "@/components/store/recently-viewed";
import { FrequentlyBoughtTogether, type FbtItem } from "@/components/store/frequently-bought";
import { getFrequentlyBoughtTogether } from "@/lib/catalog/frequently-bought-queries";
import { defaultVariant } from "@/lib/catalog/frequently-bought";
import type { ProductWithVariants } from "@/lib/types";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog/queries";
import { getProductReviews } from "@/lib/reviews/queries";
import { summarize } from "@/lib/reviews/types";
import { specEntries } from "@/lib/catalog/specs";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Not found" };
  return {
    title: p.seo_title ?? p.name,
    description: p.seo_description ?? p.description ?? undefined,
    openGraph: { title: p.name, images: p.images?.[0]?.url ? [p.images[0].url] : [] },
    alternates: await localeAlternates(`/products/${p.slug}`),
  };
}

/** Block entry for a product's default in-stock variant; null when sold out. */
function toFbtItem(p: ProductWithVariants): FbtItem | null {
  const v = defaultVariant(p);
  if (!v) return null;
  return {
    productId: p.id, slug: p.slug, name: p.name,
    variantId: v.id, variantName: (p.product_variants?.length ?? 0) > 1 ? v.name : null,
    price_minor: v.price_minor, currency: v.currency, imageUrl: p.images?.[0]?.url ?? null,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [relatedAll, reviews, fbt] = await Promise.all([
    getRelatedProducts(product.category_id, product.id, 8),
    getProductReviews(product.id),
    getFrequentlyBoughtTogether(product),
  ]);
  const fbtCurrent = toFbtItem(product);
  const fbtIds = new Set(fbt.products.map((p) => p.id));
  const related = relatedAll.filter((p) => !fbtIds.has(p.id)).slice(0, 4);
  const summary = summarize(reviews);
  const variants = product.product_variants ?? [];
  const price = Math.min(...variants.map((v) => v.price_minor));
  const currency = variants[0]?.currency ?? "LKR";
  const specs = specEntries(product.specs);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    brand: product.brand ?? undefined,
    sku: variants[0]?.sku,
    ...(summary.count > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: summary.average.toFixed(1), reviewCount: summary.count },
    }),
    offers: { "@type": "Offer", priceCurrency: currency, price: (price / 100).toFixed(2), availability: "https://schema.org/InStock" },
  };

  return (
    <div className="ws-container py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <TrackRecentlyViewed item={{
        productId: product.id, slug: product.slug, name: product.name, brand: product.brand ?? null,
        price_minor: price, compare_at_minor: variants[0]?.compare_at_minor ?? null, currency,
        imageUrl: product.images?.[0]?.url ?? null,
      }} />
      <nav className="mb-6 text-sm text-ink-soft">
        <Link href="/products" className="hover:text-accent">Products</Link> / <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery images={product.images ?? []} name={product.name} productId={product.id} />

        <div className="lg:sticky lg:top-24 lg:self-start">
          {product.brand && <p className="text-sm uppercase tracking-wide text-ink-soft">{product.brand}</p>}
          <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">{product.name}</h1>
          {summary.count > 0 && (
            <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink">
              <StarRating value={summary.average} /> <span>{summary.average.toFixed(1)} · {summary.count} review{summary.count === 1 ? "" : "s"}</span>
            </a>
          )}
          {product.description && <p className="mt-4 text-ink-soft">{product.description}</p>}
          {specs.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-sm font-medium uppercase tracking-wide text-ink-soft">Specifications</h2>
              <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {specs.map((s) => (
                  <div key={s.key} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                    <dt className="text-ink-soft">{s.label}</dt>
                    <dd className="font-medium text-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <div className="mt-6"><PdpBuy variants={variants} currency={currency} tiers={product.price_tiers} /></div>
        </div>
      </div>

      {fbtCurrent && fbt.products.length > 0 && (
        <FrequentlyBoughtTogether
          className="mt-16"
          source={fbt.source}
          current={fbtCurrent}
          companions={fbt.products.flatMap((p) => toFbtItem(p) ?? [])}
        />
      )}

      <div id="reviews" className="scroll-mt-24">
        <ReviewsSection productId={product.id} slug={slug} reviews={reviews} />
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <SectionHeader title="You might also like" />
          <ProductGrid products={related} />
        </section>
      )}

      <RecentlyViewedStrip excludeId={product.id} className="mt-20" />
    </div>
  );
}
