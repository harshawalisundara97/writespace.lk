# Real-product preview catalogue — plan

Status: RCAT-01 done 2026-11-29 (uncommitted); RCAT-02 waits for prices. (IDs are RCAT-, not PREV-: PREV-01 is the live-preview fixes task in AUDIT_FIX_PLAN.md.) Images: [product-photos/MAPPING_REPORT.md](../product-photos/MAPPING_REPORT.md).

## Goal
Let the client see WriteSpace with the real products photographed in store (21 web images in
`public/images/products/`) instead of the six fictional sample products — without touching the sample data,
`supabase/seed.sql`, any database, or the relationships the sample data feeds (orders, reviews, school packs,
book list, "frequently bought", dashboard).

## How the preview works today
- The live site has no Supabase env, so every query falls back to `src/lib/demo/data.ts` (`hasSupabase()`).
- 22 server-side modules import from it; **no client component does**, so a server-only switch is enough.
- The six sample products (`p1`–`p6`) are referenced ~43 times inside that file: collections, 3 school packs,
  the saved book list, reviews (+ photo map), 3 sample orders, 15 "frequently bought" baskets, dashboard top
  products / revenue by category, admin inventory.

## Design
1. **One switch, demo mode only:** `DEMO_CATALOG=sample|real` (server env, default `sample`). Read once in
   `src/lib/demo/catalog.ts`. Ignored whenever Supabase is configured, so production data can't be affected.
2. **Split the fixtures, keep the API:**
   - `src/lib/demo/catalogs/sample.ts` — today's catalogue-dependent fixtures, moved verbatim.
   - `src/lib/demo/catalogs/real.ts` — the real catalogue (below).
   - `src/lib/demo/data.ts` keeps catalogue-independent fixtures (users, addresses, loyalty, customers, settings)
     and re-exports the same names (`demoProducts`, `demoBundles`, `demoBookLists`, `demoOrders`, …) from the
     selected catalogue. The 22 consumers don't change.
3. **Real catalogue contents** (only facts printed on the packaging; nothing invented):
   - 21 products: name, brand, size/count exactly as in the mapping report; image `/images/products/<file>.webp`;
     description left empty unless the client supplies one. SKUs: `RP-<slug>` placeholders, marked as preview.
   - Categories: the existing five (proposed mapping below — client to confirm).
   - School packs (bundles): built only from real products, `bundle_price_minor: null` (sum of items — no invented
     pack discount).
   - Book list: same "Sample Primary School, Grade 3" list, re-pointed to real items (e.g. "CR exercise books" →
     Atlas A5 Ex Book 160, "Geometry box" → Atlas Precision). Unmatched lines stay unmatched.
   - **Reviews: none.** Fabricated reviews on real branded products shouldn't be shown to a client; pages show the
     existing "no reviews yet" state. Admin review moderation shows an empty queue.
   - Sample orders / dashboard: same fictional customers and order numbers, line items re-pointed to real products
     at the client's prices; dashboard numbers derive from those orders. "Frequently bought" baskets re-pointed to
     plausible real pairs (internal demo data, not shown as a claim).
   - Collections (Back to School / New Arrivals / Deals) and homepage banners: re-pointed to real products;
     banner text unchanged.
4. **Integrity test:** a Vitest check run against both catalogues — every referenced product/variant id exists,
   every image path exists under `public/`, slugs unique, prices are positive integers, bundle/book-list/order
   items resolve. Existing tests keep running on `sample`.

## Inputs needed before building (client / owner)
| Needed | Why | Default if not given |
|---|---|---|
| Price (LKR) per product | Cards, cart totals, orders, dashboard | **Blocker** — no prices are invented |
| Category per product (confirm mapping) | Navigation | Proposed mapping below |
| Stock display | "In stock" vs "Only N left" badge | One preview figure (e.g. 50) for all, labelled preview in admin — needs your OK |
| Descriptions (optional) | Product pages | Empty; page shows name, brand, size |
| School pack contents (optional) | `/bundles` | Proposal below |

Shelf tags in the photos are legible for only two items (Atlas Colour Pens 6 — Rs 260; Maped Color'Peps Duo — Rs 2,700);
those are the supermarket's prices, usable only if you say so.

### Proposed category mapping
- **Writing & Pens:** Atlas Colour Pens 6 · Mango Fine Liner 12 · Mango Textliter · Maped Black'Peps Auto · Atlas Sunflower HB
- **Notebooks & Paper:** ProMate Notetaker A4 · Atlas A5 Ex Book 160 · Atlas A5 Ex Book 200 · ProMate Spiralpad B5 · ProMate ThinkBook Royaux
- **Art & Craft:** Maped Color'Peps Duo 24 · Faber-Castell 12 · Atlas Colour Sparx 24 · Atlas Colour Sparx 12
- **Kids Corner:** Atlas Mind Buddies Alphabet · Maped kids scissors
- **Office & Desk:** Chemifix 250 g · Atlas Smart Cut scissors · Atlas Precision instruments · Maped compass set 9 pcs · Maped NEON compass

### Proposed school packs
- Grade 1–3 Starter: A5 Ex Book 160 ×2 · Colour Sparx 12 · Sunflower HB · Mind Buddies Alphabet
- Middle School Maths: Atlas Precision · Maped compass set 9 pcs · A5 Ex Book 200 ×2 · Sunflower HB
- Little Artist: Maped Color'Peps Duo · Colour Sparx 24 · Faber-Castell 12 · Maped kids scissors

## Tasks
| ID | Task | Done when |
|---|---|---|
| RCAT-01 | Split `demo/data.ts` into catalogue-independent part + `catalogs/sample.ts`; add `DEMO_CATALOG` switch (default `sample`) | Site identical with no env change; typecheck, all tests, build pass ☑ 2026-11-29 |
| RCAT-02 | `catalogs/real.ts` with the 21 products, mapping, packs, book list, orders, baskets (needs prices) | Integrity test passes for both catalogues |
| RCAT-03 | Verify locally with `DEMO_CATALOG=real` | Home, category, product, bundles, book list, track, account, admin pages show real products; no console errors; 375 px OK |
| RCAT-04 | Turn on for the client preview | Owner sets `DEMO_CATALOG=real` in Vercel (Preview first, then Production) — env change is the owner's |

Out of scope: `seed.sql` / any database (a real-catalogue `seed-preview.sql` for a Supabase preview project can follow
once prices exist), the 5 review-folder images, products not yet photographed.

## Risks / notes
- Uncommitted date/cart fixes in `src/` (another session) touch `cart-provider.tsx` and several pages; RCAT-01 only
  touches `src/lib/demo/**` and tests, so no overlap — but land those first to keep diffs clean.
- `product-photos/originals/` (4.3 MB) — decide whether it belongs in git.
- Homepage stats band ("12000+ customers", "500+ products") is hard-coded marketing copy; with 21 real products the
  client may question it. Separate decision.

## RCAT-01 notes (done 2026-11-29, uncommitted)
New: `src/lib/demo/catalog-types.ts` (`DemoCatalog` shape + order/refund types), `src/lib/demo/catalog.ts`
(`DEMO_CATALOG` → registered catalogue, default/unknown → `sample`; read once at module load),
`src/lib/demo/catalogs/sample.ts` (the six-product fixtures, moved verbatim by script). `data.ts` keeps the
catalogue-independent fixtures and every export name; its 22 importers are unchanged.
Verified: a temporary test compared all 27 exports (and every function on representative inputs) of the old and new
`data.ts` — identical apart from load-time timestamps; removed afterwards. New `tests/unit/demo-catalog.test.ts`
(7): switch fallback + per-catalogue integrity (unique ids/slugs/SKUs, known categories, integer prices, image files
exist, every product/variant/order reference resolves, order totals add up) — runs for each registered catalogue, so
`real` is covered automatically once added. typecheck, vitest 381/381, eslint clean, build OK. Browser (demo :3001):
18 storefront/admin/account pages 200; dashboard LKR 6,665.00, PDP reviews unchanged; no console errors.
`DEMO_CATALOG` isn't in `.env.example` yet (env files left untouched as asked) — add when RCAT-04 turns it on.
