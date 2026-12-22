# 07 — Technical Audit

Audit date: 22 December 2026 · Code: `main` @ `9acb61e`

Method: source review of `src/` and all 33 migrations, plus read-only checks of the live demo site. Typecheck, tests and build were **not** run locally (packages are not installed, and installing was out of scope). GitHub CI is green on `main`. Nothing was tested against a real database or a real payment.

**Verdict:** the foundations are good for a store this size. The risk sits in a small number of order, price and stock paths that would lose money or trust on the first busy day.

## 1. What is already strong

- **Money is safe by design.** Amounts are whole cents, and totals are recalculated on the server (`src/lib/checkout/actions.ts`, `src/lib/pricing/cart-total.ts`).
- **Database access is locked down.** Row-level security is on, sensitive functions are limited to the server role (`supabase/migrations/0030_lock_rpc_grants.sql`), and the serious holes from the 27 November audit (SEC-01 to SEC-05, BUG-01, BUG-09, BUG-12) are fixed in migrations 0030–0033.
- **Payments sit behind one interface** (`src/lib/payments/provider.ts`), so gateways can be swapped. The PayHere webhook checks signature, amount and currency.
- **Order status changes follow explicit rules** per payment method (`src/lib/orders/state-machine.ts`).
- **Good test habits.** 43 unit test files cover pricing, payments, permissions, quotes and lists; CI runs typecheck and unit tests on every pull request.
- **Staff actions are permission-checked and logged** (`src/lib/auth/permissions.ts`, `src/lib/auth/guards.ts`).

## 2. Defects

"Previous ID" refers to `docs/AUDIT_2026-11-27.md`. **New** means that audit did not list it. "Live" means it was also seen on the live site; everything else is proven from code.

### Critical — fix before taking real orders

| ID | Problem | Evidence | Effect | Previous ID |
|---|---|---|---|---|
| T01 | **Promotions never load for shoppers.** The only access rule on `promotions` is for staff, but the storefront reads them as the visitor. | `supabase/migrations/0002_rls.sql:94`; `src/lib/catalog/queries.ts:111`; used in `src/lib/cart/summary.ts:18` and `src/lib/checkout/actions.ts` | Codes, automatic discounts, free-shipping promotions and `/promotions` do nothing | New |
| T03 | **Filters and price sort run after the list is cut to 24 products**, and nothing links to page 2 (it opens only if `?page=2` is typed). | `src/lib/catalog/queries.ts:234-262`; no pagination component in `src/` | With a real catalogue most products cannot be browsed, and filters give wrong results | New |
| T04 | **Pack price is advertised but not charged.** Packs are added as separate full-price items. | `bundle_price_minor` appears nowhere in `src/lib/cart`, `src/lib/checkout` or `src/lib/pricing`; `src/components/store/bundle-add.tsx`. Live: the Grade 1–3 pack shows LKR 4,590 against LKR 5,090 for its items | Customers pay more than the price shown | New |
| T05 | **A declined card cancels the order.** The customer can retry on the same payment, and a later success is then ignored. Stripe documents that a failed payment returns to a [retryable state](https://docs.stripe.com/payments/paymentintents/lifecycle). | `src/app/api/webhooks/stripe/route.ts:34-37`; `src/lib/payments/order-payment.ts:27,54-63` | Customer charged for a cancelled order, with no alert | New |
| T07 | **Unpaid stock holds are never released.** The clean-up function has no caller. | `supabase/migrations/0003_functions.sql:84`; `vercel.json` has only the cart email job | Abandoned checkouts make items look sold out | BUG-02 |

### High

| ID | Problem | Evidence | Effect | Previous ID |
|---|---|---|---|---|
| T02 | Promotion usage limits are not enforced | `src/lib/pricing/promotions-engine.ts:37-42`; nothing writes to `promotion_redemptions` | "First 100 customers" codes are unlimited | BUG-03 |
| T06 | Products cannot be added to collections in admin | `product_collections` is written only by `supabase/seed.sql:104` | Deals, New arrivals and Back to school rails cannot be managed | New |
| T08 | Password reset cannot be completed | `src/lib/auth/actions.ts:57` sends users to `/login`; no code updates a password | Customers and staff are locked out | BUG-04 |
| T09 | Sinhala and Tamil school lists are dropped | `src/lib/booklist/match.ts:39,41,50`. Live: a three-line Sinhala list returned an "add at least one item" error | The main local feature fails in the main local languages | New |
| T10 | Live site tells search engines its address is `localhost:3000` | Live `/robots.txt`, `/sitemap.xml`, canonical and language tags | The site cannot be indexed correctly | New |
| T11 | Saving a product erases SEO text and overwrites stock with the number shown when the form was opened | `src/components/admin/product-form.tsx:98,105`; `src/lib/admin/product-actions.ts:50` | Orders placed while editing are lost from the count; no ledger entry | New |
| T12 | Random stock photos stand in for missing product photos, even in live mode; customer counts and testimonials are invented | `src/lib/catalog/demo-image.ts:14`; `src/components/store/product-gallery.tsx:33`; `src/components/store/home/stats-band.tsx` | Misleads buyers; a legal and trust risk | New |
| T13 | Refunds are checked against the order total, not what is left; the button is disabled while working, but the server has no guard against repeats | `src/lib/admin/order-actions.ts` | Over-refunding | BUG-05, SEC-08 |
| T14 | Cancelling an online order returns no stock and prompts no refund | `src/lib/admin/order-actions.ts:43-46` | Stock lost; money kept on cancelled orders | BUG-07 |
| T16 | No rate limiting on tracking, contact, stock alerts, list matching or sign-in | No limiter in `src/`; `src/lib/booklist/actions.ts:51` runs many queries per call | Order-number guessing, email abuse, database load | SEC-07 |
| T17 | Draft, archived and inactive items can be added to the cart and bought | `src/lib/cart/actions.ts` does not check status | Withdrawn items sold | BUG-08 |
| T18 | A Stripe event is lost if handling fails once; amount is not checked | `src/app/api/webhooks/stripe/route.ts:26,39-42`, compared with the PayHere route | Paid orders stuck as unpaid | BUG-06, IMP-04 |
| T22 | Admin lists and reports are cut off without warning: 100 orders, 200 customers, 1,000 rows in reports | `src/lib/admin/queries.ts:97`; `src/lib/admin/customer-queries.ts:15` | Wrong revenue figures as the store grows | BUG-10, IMP-02 |
| T23 | No error monitoring, uptime check or analytics | No such package in `package.json`; errors go to `console.error` only | Payment failures go unnoticed; no conversion data | New |

### Medium

| ID | Problem | Evidence | Effect | Previous ID |
|---|---|---|---|---|
| T15 | Sign-in forwards to any address in the link | `src/components/auth/auth-form.tsx:26` | Phishing through a trusted link | SEC-06 |
| T20 | No security headers beyond HTTPS enforcement | `next.config.ts`; live response headers | Admin and checkout can be framed by another site | SEC-10 |
| T24 | Page caching does not work | Live `/` and `/products` return `no-store`; the root layout reads cookies | Every visit hits the server and database | New |
| T25 | Product images are CSS backgrounds | 14 uses in `src/components`, including `src/components/store/product-card.tsx` | No resizing, lazy loading, alt text or image search traffic | IMP-01 |
| T26 | Accessibility gaps: pop-ups have no dialog role or focus trap, and only search closes with Escape; price slider cannot be used by keyboard; cart +/− buttons have no labels; no skip link | Only `src/components/admin/search-insights.tsx` declares a dialog; `src/components/store/catalog-filters.tsx:141-144` | Keyboard and screen-reader users cannot shop fully | New |
| T27 | CSV import treats blank cells as "set to 0" or "make draft" | `src/lib/admin/csv-actions.ts:62,78` | One bad file can empty the shop | New |
| T28 | Two checkouts at once can spend the same points | `src/lib/checkout/actions.ts` | The same points give a discount twice | BUG-13 |
| T29 | No backup or restore instructions | None in `docs/` or `README.md` | Unknown recovery time after data loss | New |
| T32 | Dashboard category chart asks for a link between order items and products that does not exist; only the variant link does | `src/lib/admin/queries.ts:50`; `supabase/migrations/0001_schema.sql` | Chart is probably empty (not run) | New |
| T34 | CI ignores lint errors and runs no browser tests | `.github/workflows/ci.yml` | Broken checkout screens can be merged | New |

### Low

| ID | Problem | Evidence | Previous ID |
|---|---|---|---|
| T19 | Product image upload trusts the browser's file type | `src/lib/admin/product-actions.ts:96-109` | SEC-09 |
| T21 | If database keys are missing in production, admin opens with sample data | `src/lib/auth/guards.ts:17`. This is what the live demo does on purpose | SEC-13 |
| T30 | Any staff member can export products and open invoices | `src/app/api/admin/products/export/route.ts`; `src/app/admin/orders/[id]/invoice/route.ts` | SEC-11 |
| T31 | Commas or brackets in the admin order search break the query | `src/lib/admin/queries.ts:99` | SEC-12 |
| T33 | Order items do not store which variant name was bought | `supabase/migrations/0001_schema.sql` | New |
| T35 | Docs disagree with reality: caching, hosting recommendation, project counts, WS-001 status | `ARCHITECTURE.md`, `PROGRESS.md`, `docs/PROJECT_MAP.md` | New |
| T36 | Cron secret uses a plain comparison; the email preview page is public (sample data only) | `src/app/api/cron/abandoned-carts/route.ts:19`; `src/app/api/email-preview/route.ts` | SEC-14 |

**Total: 36 technical findings** — 5 critical, 14 high, 10 medium, 7 low.

T01, T05 and T32 were proven by reading code and database rules. Confirm them on a test database before fixing.

### Which recommendation fixes what

| Fix | Findings |
|---|---|
| R01 | T01, T02 |
| R02 | T04 |
| R03 | T03 |
| R04 | T05, T18 |
| R05 | T07, T13, T14, T28 |
| R06 | T17 |
| R07 | T11, T27 |
| R08 | T08, T15 |
| R10 | T12 |
| R11 | T10 |
| R12 | T16, T19, T20, T21, T30, T31, T36 |
| R13 | T23, T29 |
| R15 | T06 |
| R24 | T09 |
| R26 | T33 |
| R29 | T24, T25 |
| R30 | T26 |
| R32 | T22, T32 |
| Roadmap rule 2 | T34 |
| Update with the related change | T35 |

## 3. Area scores

| Area | Rating | Why |
|---|---|---|
| Architecture | Good | Clear split between pages, components and `src/lib`; gateway interface; few dependencies |
| Database design | Good | 33 ordered migrations, constraints, ledger tables. Gaps: no district on addresses, no variant name on order items |
| API design | Good | Few routes, mostly server actions with Zod checks |
| Authentication and permissions | Fair | Solid staff model; password reset and redirect flaws |
| Validation | Fair | Server-side everywhere; phone, city and district are too loose for couriers |
| Error handling | Fair | Several database errors are ignored in admin saves (`src/lib/admin/product-actions.ts:42`) |
| Security | Fair | Data access is strong; missing rate limits and headers |
| Performance | Weak | No page caching, no image optimisation, and `getFacets` loads the whole catalogue on each request |
| SEO | Weak | Good structure, wrong site address, thin product data |
| Accessibility | Weak | Reduced-motion is respected; dialogs and slider are not usable by keyboard |
| Automated tests | Good for units, weak for journeys | Two browser specs, neither in CI |
| Logging and monitoring | Missing | Console only |
| Scalability | Weak today | T03, T22 and T24 will show with a few hundred products or orders |
| Backup and recovery | Unknown | Supabase may provide backups on the chosen plan; nothing is documented or tested |

## 4. Data protection

Sri Lanka's Personal Data Protection Act applies from **1 January 2027** for sections 2 and 3, Part I (processing) and Part III (controllers and processors), under [Gazette Extraordinary 2498/16 of 22 July 2026](https://www.dpa.gov.lk/Gazet/2498-16_E.pdf). A secondary source reported in November 2026 that customer-rights and penalty parts had no start date yet.

The store collects names, phones, addresses, order history and children's school and grade choices. Current gaps:

- The newsletter form takes an email address but records no subscription or consent (F05).
- There is no retention rule, processor list or data-request process.
- The WhatsApp preference is stored without a stated use.

This is a planning note, not legal advice. Have the privacy notice reviewed locally.

## 5. Main risks

| Risk | Likelihood | Impact | Findings |
|---|---|---|---|
| Customer charged wrongly or for a cancelled order | High once live | High | T04, T05, T18 |
| Stock figures drift from reality | High | High | T07, T11, T14, T27 |
| Real catalogue loads but cannot be browsed | Certain above 24 products per view | High | T03, T24 |
| Launch marketing fails silently | Certain | Medium | T01, T02, T06, T10 |
| Trust damage from invented claims | Medium | High | T12 |
| Incident goes unseen | High | High | T23, T29 |
| Card payments unavailable to a Sri Lankan company | High | High | Stripe's [country page](https://stripe.com/global) did not list Sri Lanka on the audit date. PayHere must be proven first |

## 6. Not verified

- Behaviour with a real Supabase project, PayHere sandbox, Resend or Google sign-in.
- Test results claimed in project docs (398 unit tests, 7 browser tests on 30 November). CI success supports the unit tests only.
- Lighthouse or load-test scores.
- Whether abandoned review photos are cleaned up (part of IMP-06).
