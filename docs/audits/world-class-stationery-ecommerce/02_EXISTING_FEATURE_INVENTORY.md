# 02 — Existing Feature Inventory

Audit date: 22 December 2026 · Code: `main` @ `9acb61e` · Live site checked: <https://write-space-lk.vercel.app>

## How to read this

| Status | Meaning |
|---|---|
| **Full** | A complete path from screen to server to database was found in the code. Small gaps are noted. |
| **Partial** | Works in part; a named piece is broken, missing or misleading. |
| **UI-only** | Shown to shoppers, with nothing real behind it. |
| **Unverified** | Code is complete, but it depends on an outside service that could not be tested. |
| **Documented only** | Promised in docs, schema or page copy, but not built (IDs `D..`). |
| **Missing** | Searched for in code and not found (IDs `M..`). |

**Important limit:** the live site runs in demo mode (no Supabase keys), where the cart is disabled. "Full" therefore means *verified in code*, not *seen working with real orders*. No local build or test run was made, because installing packages was out of scope.

Other reports refer to these IDs. Technical defects (`T..`) are in [07_TECHNICAL_AUDIT.md](07_TECHNICAL_AUDIT.md); recommendations (`R..`) are in [05_RECOMMENDED_FEATURES.md](05_RECOMMENDED_FEATURES.md).

## Totals

| Group | Count |
|---|---|
| Existing features audited (F01–F78) | **78** |
| – Full | 36 |
| – Partial | 36 |
| – UI-only | 4 |
| – Unverified | 2 |
| Documented only (D1–D7) | 7 |
| Missing features (M01–M34) | **34** |

---

## A. Storefront and content

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F01 | Homepage layout with scheduled banners | Full | `/` | `src/app/page.tsx`, `src/components/store/hero.tsx`, `src/components/admin/banners-manager.tsx` | Falls back to random stock photos when a banner has no image (T12) |
| F02 | Homepage product rails (Deals, New arrivals, Back to school) | Partial | `/` | `src/app/page.tsx`, `src/lib/catalog/queries.ts:122` | Rails read collections, but admin cannot put products into a collection (T06) |
| F03 | Homepage statistics band | UI-only | `/` | `src/components/store/home/stats-band.tsx` | Hard-coded: 12,000+ customers, 500+ products, 48h delivery, 4.8★ |
| F04 | Homepage testimonials | UI-only | `/` | `src/components/store/home/testimonials.tsx` | Three hard-coded people and quotes, not linked to reviews |
| F05 | Newsletter sign-up with 10% offer | UI-only | `/` | `src/components/store/home/newsletter.tsx`, `src/lib/newsletter.ts` | Reports success but stores nothing and sends no code |
| F06 | Header, menu and mobile menu | Partial | all | `src/components/store/header.tsx`, `src/components/store/chrome.tsx` | No account, school-list, quote or track-order link; flat categories only |
| F07 | Category pages | Partial | `/c/[category]` | `src/app/c/[category]/page.tsx` | Subcategories exist in admin but are not shown; only the first 24 products can appear |
| F08 | Promotions page with countdown | Partial | `/promotions` | `src/app/promotions/page.tsx`, `src/components/store/deals-countdown.tsx` | Active promotions cannot be read by shoppers in live mode (T01) |
| F09 | Mobile layout | Partial | all | `src/components/store/product-card.tsx` | Quick-view and quick-add buttons are invisible on touch; sale prices overlap the next card; no sticky buy bar |
| F10 | Policy and information pages | Partial | `/about`, `/shipping`, `/returns`, `/faq`, `/privacy`, `/terms` | `src/app/returns/page.tsx`, `src/app/shipping/page.tsx` | Returns say 14 days here but 7 days on product pages; shipping copy describes charges by location and weight that do not exist |
| F11 | Contact page and enquiry form | Full | `/contact` | `src/app/contact/page.tsx`, `src/app/api/contact/route.ts` | WhatsApp is a plain chat link; no rate limit |
| F12 | Sinhala / Tamil / English interface | Partial | all, `?lang=` | `src/lib/i18n/dictionaries.ts`, `src/lib/i18n/server.ts` | Covers header, footer, cart and two rails only. Checkout, product pages and emails are English. Translations are machine drafts awaiting native review |
| F13 | Drag-and-drop play shop | Full | `/play` | `src/app/play/page.tsx`, `src/components/play/play-experience.tsx` | Behind a feature flag |
| F14 | Loading, error and not-found states | Full | all | `src/app/error.tsx`, `src/app/not-found.tsx` | No `global-error` page |

## B. Product discovery

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F15 | Search with synonyms and typo tolerance | Full | `/products?q=` | `src/lib/search/queries.ts`, `src/lib/search/expand.ts`, `supabase/migrations/0024_search.sql` | Includes a starter list of Sinhala, Tamil and Singlish words |
| F16 | Search overlay (⌘K, recent searches) | Partial | all | `src/components/store/search-box.tsx` | Results show no image or price; "trending" terms are hard-coded |
| F17 | Filters (category, price, colour, age, brand, paper specs, stock) | Partial | `/products` | `src/components/store/catalog-filters.tsx`, `src/lib/catalog/queries.ts:204-270` | Price, stock, colour and spec filters run after the page is cut to 24 items (T03) |
| F18 | Sorting | Partial | `/products` | `src/lib/catalog/queries.ts:257` | Price sort only sorts the 24 loaded items; no best-seller or rating sort |
| F19 | Recently viewed | Full | `/`, product pages | `src/lib/catalog/recently-viewed.ts`, `src/components/store/recently-viewed.tsx` | Per browser only |
| F20 | Related products | Full | `/products/[slug]` | `src/lib/catalog/queries.ts:159` | Same category only |
| F21 | Frequently bought together | Full | `/products/[slug]` | `src/lib/catalog/frequently-bought.ts`, `supabase/migrations/0025_frequently_bought.sql` | Needs order history before it is useful |
| F22 | Collections | Partial | none for shoppers | `src/components/admin/categories-manager.tsx` | Create and edit only: no product assignment and no collection page |

## C. Product experience

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F23 | Image gallery with zoom and lightbox | Partial | `/products/[slug]` | `src/components/store/product-gallery.tsx:33` | Shows four random stock photos if a product has none, even in live mode |
| F24 | Variant selection | Partial | `/products/[slug]` | `src/components/store/pdp-buy.tsx` | One flat list; no separate size, ruling and colour choice; no image per variant |
| F25 | Specifications table (GSM, paper size, ruling, sheets) | Full | `/products/[slug]` | `src/lib/catalog/specs.ts`, `supabase/migrations/0007_product_specs.sql` | – |
| F26 | Stock status and low-stock message | Full | product pages and cards | `src/components/store/pdp-buy.tsx:93` | Uses a fixed "5 or fewer", not the product's own threshold |
| F27 | Quantity discounts | Full | `/products/[slug]` | `src/lib/catalog/pricing-tiers.ts`, `supabase/migrations/0009_price_tiers.sql` | – |
| F28 | Reviews with photos, helpful votes, verified badge | Full | `/products/[slug]` | `src/components/store/reviews-section.tsx`, `src/lib/reviews/actions.ts` | No post-purchase review request email |
| F29 | Back-in-stock email alerts | Full | `/products/[slug]` | `src/lib/stock-alerts/actions.ts`, `src/lib/stock-alerts/notify.ts` | Not sent when stock returns through a cancel or refund |
| F30 | Delivery date estimate | UI-only | `/products/[slug]` | `src/components/store/pdp-buy.tsx:28,144` | Always "today + 2 to 4 days, to Colombo". Ignores district, method, weekends and holidays |
| F31 | Quick view | Partial | product cards | `src/components/store/quick-view.tsx` | Invisible on touch screens; no keyboard focus handling |
| F32 | Product structured data | Partial | `/products/[slug]` | `src/app/products/[slug]/page.tsx:65-76` | Always "in stock"; no image, breadcrumb, shipping or returns data |

## D. Shopping experience

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F33 | Wishlist (guest and account) | Full | `/wishlist` | `src/components/store/wishlist-provider.tsx`, `src/lib/account/wishlist.ts` | No sharing |
| F34 | Cart drawer, saved for guests and accounts | Partial | all | `src/components/cart/cart-drawer.tsx`, `src/lib/cart/actions.ts` | Thumbnails show a letter; quantity errors and invalid codes give no message |
| F35 | Promotion engine (percent, fixed, buy-X-get-Y, free shipping, codes) | Partial | cart, checkout | `src/lib/pricing/promotions-engine.ts`, `src/lib/cart/summary.ts:18` | Never loads for shoppers (T01); usage limits not enforced (T02); no product or category scope |
| F36 | Free-shipping progress bar | Full | cart | `src/components/cart/cart-drawer.tsx` | – |
| F37 | Cart cross-sell | Partial | cart | `src/lib/cart/summary.ts:20,41` | Shows the newest products, not related ones |
| F38 | School packs / bundles | Partial | `/bundles`, `/bundles/[slug]` | `src/lib/catalog/bundles.ts:72-83`, `src/components/store/bundle-add.tsx` | Advertised pack price is never charged (T04) |
| F39 | Reorder | Full | `/account/orders` | `src/components/account/reorder-button.tsx` | – |

## E. Stationery-specific

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F40 | School book list by school and grade | Full | `/book-list` | `src/app/book-list/page.tsx`, `src/lib/booklist/queries.ts`, `supabase/migrations/0028_school_book_lists.sql` | Linked only from the footer; no shareable page per list |
| F41 | Paste-a-list matching with alternatives | Partial | `/book-list` | `src/lib/booklist/match.ts:39`, `src/lib/booklist/actions.ts:51` | Drops every line without Latin letters, so Sinhala and Tamil lists return nothing (T09) |
| F42 | Business quotes: request, priced quote, accept link, PDF, PO number | Full | `/quote`, `/quote/view/[token]` | `src/lib/quotes/actions.ts`, `src/app/quote/view/[token]/pdf/route.ts` | Linked from the footer and cart drawer, not the header |

## F. Checkout and payments

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F43 | Guest and account checkout | Partial | `/checkout` | `src/components/checkout/checkout-client.tsx`, `src/lib/checkout/actions.ts` | District is not asked for online payments; phone only needs 7 characters; the Stripe step always shows a test-card hint (line 354) |
| F44 | Delivery methods (standard, express, store pickup) | Full | `/checkout` | `src/lib/checkout/delivery.ts`, `supabase/migrations/0012_delivery_settings.sql` | – |
| F45 | Shipping price and free-shipping threshold | Partial | cart, checkout | `src/app/admin/settings/page.tsx:16-17` | One flat price for the whole country |
| F46 | Cash on delivery with fee, order cap and district list | Full | `/checkout` | `src/lib/checkout/cod.ts`, `supabase/migrations/0014_cash_on_delivery.sql` | Off by default; no phone confirmation step |
| F47 | Stripe card payments | Partial | `/checkout` | `src/lib/payments/stripe.ts`, `src/app/api/webhooks/stripe/route.ts` | A declined card cancels the order (T05). Sri Lanka is not listed on Stripe's country page |
| F48 | PayHere payments and refunds | Unverified | `/checkout` | `src/lib/payments/payhere.ts`, `src/app/api/webhooks/payhere/route.ts` | Unit-tested; sandbox end-to-end test still open in the project plan (NEXT-001d) |
| F49 | Gift wrap and message | Full | `/checkout` | `src/lib/checkout/gift.ts`, `supabase/migrations/0018_gift_wrap.sql` | Off by default; not offered on product pages |
| F50 | Confirmation page and guest-to-account offer | Full | `/checkout/confirmation/[orderId]` | `src/components/checkout/save-details.tsx`, `supabase/migrations/0026_guest_orders.sql` | – |
| F51 | Stock reservation during payment | Partial | server | `supabase/migrations/0003_functions.sql:84` | Expired holds are never released (T07) |

## G. Customer accounts

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F52 | Email and password accounts | Full | `/login`, `/register` | `src/components/auth/auth-form.tsx`, `src/lib/auth/actions.ts` | Unsafe redirect after sign-in (T15) |
| F53 | Password reset | Partial | `/forgot-password` | `src/lib/auth/actions.ts:51` | The email link leads back to sign-in; there is no page to set a new password (T08) |
| F54 | Google sign-in | Unverified | `/login` | `src/lib/auth/oauth.ts`, `src/app/auth/callback/route.ts` | Off unless keys are set |
| F55 | Order history and order detail | Partial | `/account/orders`, `/account/orders/[id]` | `src/app/account/orders/[id]/page.tsx` | Omits COD fee, gift wrap, points discount and courier link |
| F56 | Address book | Full | `/account/addresses` | `src/components/account/address-book.tsx`, `supabase/migrations/0011_addresses.sql` | No district field |
| F57 | Profile and notification preferences | Partial | `/account/profile` | `src/components/account/notification-prefs-form.tsx`, `supabase/migrations/0027_notification_prefs.sql` | WhatsApp preference is saved, but no message is ever sent |
| F58 | Guest order tracking | Full | `/track` | `src/lib/orders/track-actions.ts`, `src/lib/orders/tracking.ts` | Footer link disappears once store contact details are set (`src/components/store/site-footer.tsx:63-68`) |

## H. Marketing and retention

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F59 | Loyalty points: earn, redeem, expire | Full | checkout, account | `src/lib/loyalty/service.ts`, `supabase/migrations/0019_loyalty.sql` | Off by default; two simultaneous checkouts can spend the same points |
| F60 | Abandoned-cart email | Full | cron | `src/app/api/cron/abandoned-carts/route.ts`, `src/lib/cart/abandoned.ts` | Signed-in carts only |
| F61 | Transactional emails | Full | server | `src/lib/email/order.ts`, `src/lib/email/quote.ts` | English only |
| F62 | SEO: metadata, sitemap, robots, language tags | Partial | all | `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/i18n/seo.ts` | On the live site every URL points to `http://localhost:3000` (T10) |

## I. Administration

| ID | Feature | Status | Route | Source | Missing or incomplete |
|---|---|---|---|---|---|
| F63 | Dashboard | Partial | `/admin` | `src/lib/admin/queries.ts:50,71` | Category chart uses a database link that does not exist; top products count cancelled orders |
| F64 | Order management, notes, tracking, invoice, packing slip | Partial | `/admin/orders` | `src/lib/admin/order-actions.ts`, `src/lib/orders/state-machine.ts` | List stops at 100 orders; cancelling an online order does not return stock |
| F65 | Refunds | Partial | `/admin/refunds` | `src/lib/admin/order-actions.ts` | Several partial refunds can exceed the total; the restock option returns every item, even on a partial refund |
| F66 | Products and variants | Partial | `/admin/products` | `src/components/admin/product-form.tsx:98`, `src/lib/admin/product-actions.ts:50` | Each save erases SEO text and overwrites current stock (T11) |
| F67 | Product CSV import and export | Partial | `/admin/products` | `src/lib/admin/csv-actions.ts:62,78` | A blank stock cell becomes 0; a blank status becomes draft; no images, specs or descriptions |
| F68 | Categories and collections | Full | `/admin/categories` | `src/lib/admin/category-actions.ts` | See F22 for product assignment |
| F69 | Inventory, stock ledger, demand list | Partial | `/admin/inventory` | `src/lib/admin/inventory-actions.ts` | Product form and CSV changes skip the ledger; no low-stock alert |
| F70 | Promotions and banners | Full | `/admin/promotions`, `/admin/banners` | `src/lib/admin/promo-actions.ts` | – |
| F71 | Bundle and book-list builders | Full | `/admin/bundles`, `/admin/book-lists` | `src/lib/admin/bundle-actions.ts`, `src/lib/admin/book-list-actions.ts` | A bundle cannot hold two variants of one product |
| F72 | Customers: view, block, adjust points | Partial | `/admin/customers` | `src/lib/admin/customer-queries.ts` | List stops at 200; no search |
| F73 | Quotes | Full | `/admin/quotes` | `src/lib/admin/quote-actions.ts` | – |
| F74 | Review moderation | Full | `/admin/reviews` | `src/lib/admin/review-actions.ts` | – |
| F75 | Search insights and synonyms | Full | `/admin/search` | `src/lib/admin/search-queries.ts` | – |
| F76 | Reports (sales, tax, products) | Partial | `/admin/reports` | `src/lib/admin/reports.ts:5`, `src/lib/admin/report-queries.ts` | Part-refunded orders left out; refunds not subtracted; day boundaries in UTC; silent 1,000-row cap |
| F77 | Staff roles with eight permissions, store settings | Full | `/admin/staff`, `/admin/settings` | `src/lib/auth/permissions.ts`, `src/lib/admin/settings-actions.ts` | No read-only permissions |
| F78 | Audit log | Full | `/admin/audit` | `src/components/admin/audit-table.tsx` | Bulk product changes log a count, not which products |

---

## Documented only

| ID | Promise | Where promised | Reality |
|---|---|---|---|
| D1 | Cached, incrementally rebuilt pages | `ARCHITECTURE.md`; `revalidate = 60` in `src/app/page.tsx` | The live site returns `no-store` on `/` and `/products`, because the root layout reads cookies |
| D2 | Promotion usage limits | Admin form and `promotion_redemptions` table | Nothing writes to the table |
| D3 | Delivery charge by location and weight | `/shipping` copy | One flat fee |
| D4 | Build-your-own bundle | Demo banner in `src/lib/demo/catalogs/sample.ts` | Links to fixed packs |
| D5 | Phone OTP sign-in | `docs/CUSTOMER_ENHANCEMENTS_PLAN.md` (CUST-06) | Not built |
| D6 | Referral programme | `docs/CUSTOMER_ENHANCEMENTS_PLAN.md` (CUST-09) | Not built |
| D7 | Calculators as a product category | `TASK_BACKLOG.md` (WS-002) | Not built; waiting for product data from the client |

## Missing features

Absence was checked by searching `src/` and `supabase/`. Four documented-only items are also counted here because shoppers do not have them: D4 (M17), D5 (M11), D6 (M08) and D7 (M30). D3 is M26.

| ID | Missing feature | ID | Missing feature |
|---|---|---|---|
| M01 | Catalogue pagination or "load more" | M18 | School or teacher portal |
| M02 | Product video | M19 | Family / multi-child profiles |
| M03 | Product questions and answers | M20 | School-list photo or PDF upload |
| M04 | Product comparison | M21 | Low-stock alerts to staff |
| M05 | Save for later | M22 | Product finder quiz |
| M06 | Gift cards | M23 | Live chat |
| M07 | Store credit | M24 | Buying guides or blog |
| M08 | Referral programme | M25 | Occasion reminders |
| M09 | Subscriptions or replenishment reminders | M26 | District or weight delivery pricing |
| M10 | Personalised products | M27 | Courier booking integration |
| M11 | Phone OTP sign-in | M28 | Buy now, pay later |
| M12 | WhatsApp or SMS order updates | M29 | Sticky mobile add-to-cart bar |
| M13 | Customer cancellation and return requests | M30 | Calculator products and category |
| M14 | Web analytics | M31 | Demand forecasting |
| M15 | Error monitoring and alerting | M32 | Refill and compatible-item links |
| M16 | Rate limiting | M33 | Self-service data export and account deletion |
| M17 | Build-your-own kit | M34 | Backup and recovery runbook |
