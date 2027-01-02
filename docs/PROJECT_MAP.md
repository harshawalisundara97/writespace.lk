# WriteSpace.lk — Project Map

> Read only when you need to find where something lives (checked against the tree 2026-11-19).

A factual map of the repository as it exists. For the system design, data model,
and rationale see [../ARCHITECTURE.md](../ARCHITECTURE.md); for local setup and
env vars see [../README.md](../README.md). This file avoids repeating those.

Stack: Next.js 16 (App Router, TypeScript strict) · Supabase (Postgres/Auth/Storage/RLS)
· Stripe/PayHere behind a provider interface · Resend · Tailwind v4 · Zod.

> **Demo mode:** when Supabase env vars are absent, `src/lib/env.ts` (`hasSupabase()`)
> makes queries return in-repo fixtures from `src/lib/demo/data.ts`, so the whole
> app renders without a backend. Writes degrade to no-ops/toasts.

## Directory overview

| Path | Responsibility |
|---|---|
| `src/app/` | Routes (App Router): storefront, auth, `/admin`, `/account`, API handlers |
| `src/components/` | UI by area: `store/`, `admin/`, `account/`, `cart/`, `checkout/`, `auth/`, `i18n/`, `ui/` |
| `src/lib/` | Server/business logic (see below) |
| `src/middleware.ts` | Refreshes the Supabase session; returns a 503 maintenance page when production lacks the Supabase keys; gates `/admin/*` and `/api/admin/*` (requires an `admin_users` row) and `/account/*` (requires sign-in) |
| `supabase/` | `migrations/` (0001–0036), `production/` (check, verify and first-admin scripts for the real database), `seed.sql`, `setup.sql` (one-shot paste), local `config.toml` |
| `tests/` | `unit/` (Vitest, 52 files), `db/` (access and order tests on a throwaway Postgres), `e2e/` (Playwright) |
| `public/` | Static SVGs (+ untracked `images/` demo product images) |

## Main entry points

- `src/app/layout.tsx` — root layout; site metadata, fetches categories/cart/wishlist/settings, wraps storefront in `components/store/chrome.tsx`.
- `src/app/page.tsx` — storefront home.
- `src/app/admin/layout.tsx` + `src/app/admin/page.tsx` — admin shell + dashboard (own chrome; storefront chrome is hidden under `/admin`).
- `src/app/account/layout.tsx` — signed-in account area.
- `src/app/api/webhooks/stripe/route.ts` — Stripe webhook (signature-verified, idempotent, marks paid/failed).
- `src/app/api/webhooks/payhere/route.ts` — PayHere notify_url (md5sig-verified, idempotent, amount-checked, marks paid/failed).
- `src/app/api/cron/abandoned-carts/route.ts` — daily cron (Bearer `CRON_SECRET`), scheduled in `vercel.json`.
- `src/app/api/admin/{products,reports}/export` — CSV exports; `api/contact` — enquiry form; `api/email-preview`.
- `src/app/sitemap.ts`, `src/app/robots.ts` — SEO routes.

## Important modules (`src/lib/`)

| Module | Responsibility |
|---|---|
| `supabase/` | `server.ts` (SSR client), `client.ts` (browser), `admin.ts` (service-role, server-only) |
| `pricing/` | `money.ts` (integer minor units), `cart-total.ts`, `promotions-engine.ts` (pure, unit-tested) |
| `payments/` | `provider.ts` (interface), `stripe.ts`, `payhere.ts` + `payhere-checkout.ts` (redirect + notify verify) + `payhere-refund.ts` (Merchant API OAuth + refund), `online.ts` (is online payment set up), `order-payment.ts` (shared markPaid/markFailed), `index.ts` (checkout selector + `paymentProviderByName` for refunds) |
| `orders/` | `state-machine.ts` (status transitions), `number.ts`, `tracking.ts` + `track-actions.ts` (guest `/track`) |
| `auth/` | `guards.ts` (`requirePerm`), `permissions.ts` (permission registry + staff guards), `user.ts`, `actions.ts` |
| `catalog/` | `queries.ts`, `search-action.ts`, `specs.ts` (spec fields/filters), `pricing-tiers.ts` (bulk pricing), `bundles.ts`, `variant-color.ts` |
| `cart/` | `actions.ts`, `summary.ts`, `clear.ts` (post-order clear), `abandoned.ts` + `unsubscribe-actions.ts` (abandoned-cart email) |
| `security/` | `form-token.ts` (signed checkout page, one order per page), `rate-limit.ts` (request limits, stored in the database) |
| `checkout/` | `actions.ts` (server-recomputed totals; cash orders through `place_cod_order`, migration 0036), `delivery.ts`, `cod.ts`, `gift.ts` |
| `reviews/` | `queries.ts`, `actions.ts`, `types.ts` |
| `email/` | `order.ts` (order templates + `renderOrderEmail`), `enquiry.ts`, `quote.ts`, `marketing.ts` |
| `booklist/` | `match.ts` (pure list parser + scorer), `actions.ts` (`matchBookList`) |
| `stock-alerts/` | back-in-stock requests + `notify.ts` (emails on restock) |
| `loyalty/` | `rules.ts`, `service.ts` (earn/redeem/expire ledger), `queries.ts`, `admin-queries.ts` |
| `quotes/` | B2B quotes: `rules.ts`, `actions.ts`, `queries.ts` (token view link) |
| `i18n/` | si/ta/en: `config.ts`, `dictionaries.ts`, `server.ts`, `seo*.ts` (hreflang/canonical) |
| `admin/` | server actions + admin queries: `catalog-queries`, `queries` (orders/dashboard/customers/refunds), `order-actions`, `product-actions`, `inventory-actions`/`inventory`, `promo-actions`, `category-actions`, `review-actions`, `customer-actions`/`customer-queries`, `settings-actions`, `staff-actions`, `csv-actions` + `csv-plan` (checks rows before saving), `stock` (the one way to change stock), `product-form-values`, `number-input`, `bundle-*`, `quote-*`, `reports`/`report-queries` |
| `account/` | `queries.ts`, `actions.ts`, `wishlist.ts`, `addresses.ts` (address book) |
| `validation/` | Zod schemas: `checkout.ts`, `product.ts`, `admin.ts`, `address.ts`, `bundle.ts`, `quote.ts`, `phone.ts` (Sri Lankan numbers) |
| `demo/data.ts` | In-repo fixtures used when Supabase is not configured |
| `env.ts`, `types.ts`, `utils.ts`, `newsletter.ts` | Env guard, shared types, helpers |

## Where to find implementations

- **Storefront pages:** `src/app/page.tsx`, `products/`, `c/[category]/`, `bundles/`, `book-list/`, `quote/`, `track/`, `promotions/`, `wishlist/`, `checkout/`; content pages `about/ contact/ faq/ shipping/ returns/ privacy/ terms/`.
- **Admin sections:** `src/app/admin/<section>/` with matching UI in `src/components/admin/` and logic in `src/lib/admin/`. Nav + permissions: `src/components/admin/admin-nav.tsx`.
- **Pricing/promotions:** `src/lib/pricing/` (tested by `tests/unit/pricing.test.ts`).
- **Order lifecycle:** `src/lib/orders/state-machine.ts` + `src/lib/admin/order-actions.ts` (transitions, refunds, emails).
- **Email templates / preview:** `src/lib/email/order.ts`; preview at `GET /api/email-preview?type=confirmation|shipped|refunded`.
- **Auth/RLS boundary:** `src/middleware.ts`, `src/lib/auth/guards.ts`, SQL policies and grants in `supabase/migrations/0035_explicit_api_grants.sql` (replaces all earlier ones; also in `setup.sql`).

## Important configuration files

| File | Purpose |
|---|---|
| `next.config.ts` | Next.js config |
| `tsconfig.json` | TypeScript (strict), `@/*` path alias → `src/*` |
| `eslint.config.mjs` | ESLint (eslint-config-next) |
| `vitest.config.ts` | Unit test config |
| `playwright.config.ts` | E2E config |
| `.env.example` (tracked) / `.env` (gitignored) | Supabase/Stripe/Resend keys, `NEXT_PUBLIC_SITE_URL` |
| `supabase/setup.sql` | Local/demo only: one-shot schema + sample data. Production uses [PRODUCTION_DATABASE_SETUP.md](PRODUCTION_DATABASE_SETUP.md) |

## Build and test commands

| Command | What |
|---|---|
| `npm run dev` | Dev server (`next dev`) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` / `npm run test:watch` | Vitest unit tests |
| `npm run test:db` | Database access and order tests (needs Postgres 15+ installed; never touches Supabase) |
| `npm run e2e` | Playwright E2E (`tests/e2e/storefront.spec.ts`) |
| `npm run db:push` | Apply Supabase migrations |
| `npm run db:seed` | Load `supabase/seed.sql` |

## Module dependencies (high level)

- UI/pages → `lib/*` queries & server actions → `lib/supabase/*` (or `lib/demo/data.ts` in demo mode).
- Admin write actions → `lib/auth/guards.requirePerm` → `lib/supabase/admin` (service role) → `audit_logs`.
- Checkout/orders → `lib/pricing/*` + `lib/orders/state-machine` + `lib/payments/*`; Stripe/PayHere webhooks → `lib/payments/order-payment` → order/payment updates + `lib/email/order`.
- Root layout → `components/store/chrome` → cart/wishlist/quick-view providers (client), wired with server-fetched data.
