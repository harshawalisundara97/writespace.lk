# WriteSpace.lk — Progress

## HANDOFF 2026-12-24 — whole-app gap analysis (IN PROGRESS, read this first)

**Request (Harsha):** a complete gap analysis of the whole app, reporting only. No fixes, no source or `TASK_BACKLOG.md` changes, no WS-004, no merge or deploy. The commit and push of this branch were asked for by Harsha on 2026-12-24 so work can continue from another account.

**Done:** code reading, evidence, checks. **Left:**
1. Write ten documents in `docs/analysis/gap-analysis/` (none exist yet). The original list of ten names was not found in the repo or transcripts. Suggested: 01 summary and state, 02 feature inventory, 03 customer, 04 cart/checkout/payment/orders, 05 admin, 06 database and business logic, 07 security and integrations, 08 responsive/accessibility/SEO/languages, 09 tests and unverified, 10 register and roadmap.
2. Classify every feature: COMPLETE / PARTIAL / UI ONLY / BROKEN / MISSING / UNVERIFIED / BLOCKED. Each gap needs: ID (`GAP-001`…), feature, problem, evidence, business impact, priority P0–P3, solution, acceptance criteria, dependencies. Cross-reference SEC/BUG/IMP (`docs/AUDIT_2026-11-27.md`), AUD (`docs/AUDIT_FIX_PLAN.md`), T/N/B IDs (`docs/audits/world-class-stationery-ecommerce/07` and `10`), and WS IDs.
3. Optional: phone/tablet sweep of the live site. It was started but the browser failed to launch, so there are no results.
4. Report to Harsha: current state, gaps by priority, tested versus unverified.

### State of the code
- Started from local `main` `966c79e`, which is 2 commits behind GitHub `main` (`adeb13d`).
- **WS-003 was already merged on GitHub** (https://github.com/harshawalisundara97/writespace.lk/pull/8) before this session built it again. The WS-003 code on this branch is a **duplicate** and will conflict. Do not merge this branch as it is; Harsha decides which version to keep.
- 43 changed files, all from this session (35 modified, 3 deleted, 5 new); no unrelated user changes were found. Deleted: `home/stats-band.tsx`, `home/testimonials.tsx`, `lib/catalog/demo-image.ts` (still in history at `966c79e`).
- Before the "analysis only" instruction, this session had already set WS-003 to REVIEW in `TASK_BACKLOG.md` and edited this file.

### Checks run 2026-12-24
- Unit tests 416/416 (44 files); typecheck OK; lint 32 problems (12 errors, 20 warnings). `npm audit` failed (registry 405), so dependency advisories are unknown.
- Earlier the same day, for WS-003: demo and database-mode builds OK; browser tests 40 passed, 1 failed ("add to cart opens the drawer", needs a database), 1 skipped (Stripe placeholder); 26/26 checks against a stand-in database server, not real Supabase.
- Live site read: robots, sitemap and canonical say `http://localhost:3000`; pages are `no-store`; no security headers except HSTS; `/admin` and `/api/email-preview` open publicly (demo data).
- Throwaway probe of real functions: Sinhala and Tamil list lines give 0 results; a promotion with usage limit 1 still applies because checkout passes no counts; "Buy X get Y" saved by admin gives 0 discount; "Home ad" banners are rejected by validation.
- The 22 Dec audit ran order, refund, stock and promotion code on a throwaway database (doc 10, section 2). Not repeated.
- **Not verified:** real Supabase, real cart and checkout in this session, PayHere/Stripe, Resend, Google sign-in, admin pack-price note, Sinhala/Tamil wording (marked machine-drafted in `dictionaries.ts:2`), signed-in pages, Safari/Firefox, admin on phones. Docker was off.

### Findings: before cash opening
- "Pay online" is always shown and is the default (`checkout-client.tsx:62,278`); the server accepts it too (N15, WS-005). Orders cash cannot cover have no way forward.
- Fake cash orders: phone is only 7–20 characters, no limit, stock taken at once (N17, WS-006).
- Contact form says "received" even when nothing was sent: `/api/contact` drops `delivered`; enquiries are not stored.
- Product save overwrites stock and clears SEO text (`product-actions.ts:51`, `product-form.tsx:98`); blank CSV cells reset price, stock and status (`csv-actions.ts:62-78`); inventory edits race and ignore `reserved` (T11, T27, N13, WS-004).
- `setup.sql` lacks the six delivery columns of migration `0012`, so saving settings fails on a database built from it; it also adds sample products and offers (N11, N14, WS-005).
- Site address falls back to localhost in 13 places (T10). Sinhala/Tamil need native review, or hide the switch.
- Damage deadline: this branch's `shipping/page.tsx:71` says 7 days of dispatch, returns/FAQ say delivery. GitHub `main` and the live site already say delivery.

### Findings: before online payment
- A declined card cancels the order and a later success is ignored (T05; `order-payment.ts:27`). `commit_stock` errors are ignored (N04).
- Unpaid holds are never released: `sweep_expired_reservations` has no caller (T07).
- Stripe: a failed event is not retried, and amount/currency are not checked (T18, N05).
- Refunds: checked against the total, not the remainder; a partial refund restocks everything; failed refunds are recorded as done (`order-actions.ts:97-173`; T13, N01, N08). Cancel and "Mark paid" leave stock and money wrong (T14, N02, N03).
- PayHere has never been run end to end.

### Findings: high
- Promotions never load for shoppers: staff-only policy (`0002_rls.sql:94`, `queries.ts:117`; T01). Limits not enforced (T02). The promotion form has no limit fields and saves null over them; editing a banner there wipes its dates.
- No page links beyond 24 products; filters and price sort run after the cut (`queries.ts:240-271`; T03).
- Admin pages check only "is staff", not the permission: customers, orders, reports by URL. Product export and invoices too (T30).
- Password reset dead-ends (`auth/actions.ts:57`; T08). Open redirect (`auth-form.tsx:26`; T15).
- Order and enquiry emails ignore Resend's returned `error`; with no key, stock alerts and reminders are marked as sent (`marketing.ts:57-60`).
- No rate limits, error monitoring, analytics or backup/restore guide (T16, T23, T29). Admin opens with demo data if keys are missing (`guards.ts:17`; T21).
- Drafts and inactive items can be bought (T17). No duplicate-order protection: a new random key per call (`checkout/actions.ts:101`).
- Cash and invoice refunds cannot be recorded (N06). Confirmation page says "Payment processing…" for failed, cancelled and invoice orders (N09).
- Dashboard and reports: refunds not subtracted, UTC days, rows cut at API limits; order list stops at 100, customers and products at 200, with no paging (T22, T32, N12).
- Quick add uses `variants[0]` while the card shows the lowest price (`product-card.tsx:22-23,46`).
- No checkout browser test in CI; lint does not block; CI has no build (T34).

### Findings: medium and low
- Shop: category "Age" filter does nothing; price chip clears only the minimum; no sign-in link in header; policy pages promise a tracking link and analytics cookies that do not exist; prices "include tax" but tax is added on top when set (default 0); no message for a bad promo code; reorder says "Added 0 items" as success; wishlist stays after sign-out; staff see everyone's orders under "My orders" (`order_read_own` includes `is_admin()`).
- Account: order page misses cash fee, points, gift wrap, courier link; no email/password change, data export or deletion; no cancel/return request (deferred by owner).
- Admin: products cannot be added to collections (T06); "category" banners are never shown; dates saved as UTC (5.5 h off); order search breaks on commas (T31); deleting a product that is in a cart fails silently; pack and book-list saves delete lines before re-adding; no guard on simultaneous status changes; no staff email on new orders was seen in `lib/checkout`, `lib/payments` or `lib/email`.
- Quotes: "emailed a copy" always shown; converting twice at once takes stock twice. Loyalty points can be spent twice (T28; off by default). Free-delivery offer can be lost behind another (N10). Curated pack price is not charged (T04). Variant name not on order items (T33). District asked only for cash.
- Security: no security headers (T20); image upload trusts the browser's type (T19); staff can write directly past status rules and audit; product export lacks the spreadsheet-formula guard; PayHere chargebacks only logged.
- Accessibility/SEO: pop-ups lack dialog roles; no skip link; price slider not keyboard-usable; accent text contrast 2.62:1 on paper; quick-add buttons are invisible (opacity 0) without hover; CSS background images (11 files); structured data always "InStock"; sitemap misses info pages; 81 of 88 customer files have no translation.
- Newsletter stores nothing (AUD-13, waiting on owner).

### Looks sound from reading
Server-side totals, stock RPC grants, PayHere signature and amount check, blocked-customer checks, verified-email guest claims, staff-change rules, review photo checks, OAuth redirect.

> Current state only, not a diary. Per-task detail: the plan docs below + Git.
> Pre-2026-11-19 detailed log: [docs/archive/PROGRESS_2026-11-17.md](docs/archive/PROGRESS_2026-11-17.md) (read only if needed).
> **Last updated:** 2026-12-24 · **Branch:** `main` · **Last commit:** see `git log`

## Status
Storefront + admin dashboard are feature-complete and committed. Without Supabase env vars
the app runs in **demo mode** (fixtures via `hasSupabase()`); recent features were verified
against a **local Supabase** (config added in `c41f981`). Production Supabase, Stripe/PayHere
and Resend keys: **not set / unknown**. `vercel.json` exists; production deploy status: **unknown — confirm**.

## Current task
- WS-003 (truthful shop: photos, claims, policies, preview label): **REVIEW — built and checked 2026-12-24, not committed.** Policy facts now live in `src/lib/store-policy.ts`. Open points for Harsha: [TASK_BACKLOG.md](TASK_BACKLOG.md) WS-003.
- WS-001 (interactive `/play` drag-and-drop shop, flag `NEXT_PUBLIC_PLAY_ENABLED`): **DONE — closed by Harsha 2026-12-23** after a drag test on a real phone; merged in PR #4 (`49623f2`). The flag is still off on the live site. All six phases — pointer tilt + Framer drag with long-press-to-pick-up on touch, tap/keyboard fallback, 3D basket, scroll-story intro, reduced-motion, demo degradation. New: `src/app/play/`, `src/components/play/*`, `src/lib/play/*`, homepage `PlayEntry`, `tests/e2e/play.spec.ts`; `src/lib/env.ts` flag; `playwright.config.ts` passes the flag. Details: [TASK_BACKLOG.md](TASK_BACKLOG.md) WS-001.
- RCAT-01 (demo catalogue switch `DEMO_CATALOG`, default `sample`; sample fixtures split out unchanged) verified and committed 2026-11-29. Plan: [docs/REAL_CATALOG_PREVIEW_PLAN.md](docs/REAL_CATALOG_PREVIEW_PLAN.md); RCAT-02 waits for product prices. Real product images (uncommitted): 21 in `public/images/products/`, report in `product-photos/MAPPING_REPORT.md`.
- PREV-01 (live-preview fixes: demo add-to-cart notice, Sri Lanka times, reminder link → `/checkout`) verified locally 2026-11-29; committed on branch `fix/prev-01-live-preview` 2026-11-30 (PR pending). Real product photos: separate task, not started.
- AUD-04 (cart cleared after order + checkout insert errors) verified on local Supabase 2026-11-28 — committed 2026-11-28.
- AUD-03 (review re-moderation + verified flag + author name) verified on local Supabase 2026-11-28 — committed 2026-11-28.
- AUD-02 (customer row guard + enforce blocking) verified on local Supabase 2026-11-28 — committed 2026-11-28.
- AUD-01 (stock RPC grants + staff self-promotion) verified on local Supabase 2026-11-28 — committed 2026-11-28.
  Audit: [docs/AUDIT_2026-11-27.md](docs/AUDIT_2026-11-27.md), fixes: [docs/AUDIT_FIX_PLAN.md](docs/AUDIT_FIX_PLAN.md).
- CUST-07 verified on local Supabase 2026-11-27 — committed 2026-11-28.
- All work committed and pushed to `main` 2026-11-28; Vercel deploys from `main` (live site runs in demo mode — no Supabase env set).

## Completed (latest)
| Area | Tasks | Commit |
|---|---|---|
| Customer roadmap | TASK-001–010 | up to `842d5f0` |
| Admin roadmap | TASK-ADMIN-001–008 | `626c08d`, `4de2e03`, `b13711c`, `c41f981` |
| Next features | NEXT-001a (PayHere redirect), 002 COD, 003 tracking, 004a–b book list, 005 stock alerts, 006 abandoned cart, 007 gift wrap, 008 loyalty, 009 quotes, 010a–c si/ta UI | `d864a96` |
| Homepage ad section + demo images | — | `b757d3c` |
| PayHere notify webhook | NEXT-001b | 2026-11-23 (with 001c) |
| PayHere admin refunds (Merchant API; refund via the payment's own provider) | NEXT-001c | 2026-11-23 |
| Search quality: synonyms (incl. si/ta), typo tolerance, zero-result log + `/admin/search` | CUST-01 | 2026-11-28 |
| Recently viewed strip (localStorage; PDP, home, cart drawer; max 12) | CUST-02 | 2026-11-28 |
| Frequently bought together (co-purchase RPC ≥ 3 orders, cached 1 h; PDP block + "add all"; related fallback) | CUST-03 | 2026-11-28 |
| Guest → account: "save your details" on confirmation page; guest orders attach on verified email (trigger) and on sign-in | CUST-04 | 2026-11-28 |
| Google sign-in (gated by `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`): `/auth/callback`, buttons on login/register/checkout; guest cart carried over on any sign-in (Google consent hop untested until the OAuth client exists) | CUST-05 | 2026-11-28 |
| Admin saved school book lists: `/admin/book-lists`, per school + grade + year, paste → matcher, unmatched lines kept as text, draft/publish, copy to next year (migration `0028`) | NEXT-004c | 2026-11-28 |
| `/book-list` school/grade picker: published lists only (no staff notes), saved product + variant preselected, unmatched lines get matcher alternatives; paste flow unchanged, picker hidden when no lists | NEXT-004d | 2026-11-28 |
| Review photos (≤ 3, private bucket, signed URLs, moderated with the review) + helpful votes (one per customer, sort by helpful) (migration `0029`) | CUST-07 | 2026-11-28 |
| Stock RPCs (`reserve/release/commit_stock`, `restock`, `sweep_expired_reservations`) service-role only; `admin_users` writes admin-role only (migration `0030`) | AUD-01 | 2026-11-28 |
| Customer row guard (`is_blocked`/`email`/`id`/`created_at` pinned on self-update; migration `0031`) + blocked customers refused at sign-in, checkout, reviews, votes, quotes | AUD-02 | 2026-11-28 |
| Reviews: customer edit re-moderates; `verified` only from a paid order with the product; `author_name` stored ("First L."); authors read own reviews; customer inserts can't self-approve (migration `0032`) | AUD-03 | 2026-11-28 |
| Cart cleared of purchased lines after COD placement / payment (`orders.cart_id`, migration `0033`); `order_items`/`payments` insert errors release + cancel | AUD-04 | 2026-11-28 |
| Notification preferences: `/account/profile` toggles + `/unsubscribe` edit the same flags; back-in-stock honours opt-out; WhatsApp stored only (migration `0027`) | CUST-08 | 2026-11-28 |

Details and per-task notes: [docs/NEXT_FEATURES_PLAN.md](docs/NEXT_FEATURES_PLAN.md),
[docs/ADMIN_DASHBOARD_IMPLEMENTATION_PLAN.md](docs/ADMIN_DASHBOARD_IMPLEMENTATION_PLAN.md),
[docs/CUSTOMER_ECOMMERCE_IMPLEMENTATION_PLAN.md](docs/CUSTOMER_ECOMMERCE_IMPLEMENTATION_PLAN.md).

## Pending
- Audit fixes AUD-05…AUD-14 ([docs/AUDIT_FIX_PLAN.md](docs/AUDIT_FIX_PLAN.md)). AUD-13 waits on the owner.
- TASK-NEXT-001d PayHere sandbox E2E incl. a refund (needs merchant + Business App creds).
- TASK-NEXT-010d native-speaker review of si/ta strings (human task).
- CUST-05: owner creates the Google OAuth client (steps in the plan's CUST-05 notes), then one real Google sign-in.
- CUST-06, 09 (see customer enhancements plan; both wait on owner decisions); CUST-01 synonym wording needs owner/native review.
- Launch setup: production Supabase (run migrations `0001`–`0033` or `supabase/setup.sql`; keep Auth "Confirm email" ON — CUST-04 relies on it), `RESEND_API_KEY` + `ORDER_EMAIL_FROM`, payment keys, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`/`UNSUBSCRIBE_SECRET`, persistent deploy.

## Decisions
- Money = integer minor units (LKR cents); format only at display.
- Payments behind `PaymentProvider` (Stripe default; PayHere via `PAYMENT_PROVIDER=payhere`). Refunds use `payments.provider`, not the env default.
- 2026-11-23: PayHere refunds via Merchant API (`PAYHERE_APP_ID`/`PAYHERE_APP_SECRET`); always sends `amount` (partial or full).
- Admin defense in depth: middleware + `requirePerm` + RLS; every admin write audited.
- Schema kept in step across `supabase/migrations/*`, `seed.sql`, `setup.sql`.
- 2026-11-16: COD LKR 150 fee, max LKR 25,000, admin-picked districts; courier tracking manual links; book list paste-only.
- 2026-11-17: loyalty 1 pt/LKR 100, 1 pt = LKR 1, max 50%, 12-month expiry; si/ta drafted by Claude, native review before launch.
- 2026-11-25: "Frequently bought together" needs ≥ 3 distinct paid/delivered orders per pair; out-of-stock items hidden.
- 2026-11-25: Google sign-in ships hidden until the OAuth client exists (`NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=1`); redirect URLs local + `writespace.lk` + `www.writespace.lk` (`/**`). No schema change. Signed-out cart is adopted on sign-in (larger quantity wins).
- 2026-11-26: Marketing email is opt-in (default off); cart reminders and back-in-stock default on; order emails always sent. Any future marketing sender must filter `marketing_email_opt_in`.
- 2026-11-27: Review photos ≤ 3 (JPEG/PNG/WebP, ≤ 5 MB), moderated with the review; private bucket + signed URLs; browser uploads via signed upload URLs.
- 2026-11-25: Guest orders attach only to a verified email (DB trigger on `auth.users`), same email case-insensitive; first saved address seeded from the latest guest delivery order.

## Known issues / limitations
- Audit 2026-11-27 findings (SEC/BUG/IMP IDs) live in [docs/AUDIT_2026-11-27.md](docs/AUDIT_2026-11-27.md); items below are the older list.
- Demo mode: admin writes no-op / show a toast by design.
- Cart and checkout need Supabase; not browser-checkable in demo mode.
- `/track` has no rate limiting.
- Loyalty: two simultaneous checkouts could double-spend points.
- Back-in-stock: restocks from cancelled/refunded orders don't notify.
- Invoice (B2B) orders: refunds are manual bank refunds.
- si/ta: UI strings only (product content English); system fonts.
- Guest → account: no loyalty points for orders attached after the fact; local Supabase has email confirmations off, so the "check your inbox" path is unit/SQL-tested only.
- Google sign-in: production must allow `https://writespace.lk/**` and `https://www.writespace.lk/**` as redirect URLs, or Supabase falls back to the Site URL.
- Blocking is checked per action; an already signed-in blocked customer keeps browsing until their next guarded action. Guest quotes/checkout stay open to anyone (by design).
- Reviews: `verified` and `author_name` are fixed at insert (a later purchase or name change doesn't update them; reviews written before `0032` were backfilled). Photo uploads abandoned before finalising stay in the bucket until the review is deleted.
- Product images: all `public/images/*.jpg` are unrelated stock photos; products without a photo show a "Photo coming soon" tile. Real photos task pending.
- Pack (bundle) curated prices are saved but not charged; the shop shows the item total.
- Contact form confirms receipt even when no email provider is configured.
- si/ta: homepage section labels are hard-coded English.
- PayHere chargebacks (-3) are only audit-logged; order status unchanged.
- PayHere refund API has no idempotency key; a retried admin refund could double-refund at PayHere (pending `refunds` row is the only guard). Live mode needs the server IP whitelisted by PayHere support.
- Open: Stripe LKR support / day-1 gateway (ARCHITECTURE.md §12).

## Last verification
2026-12-24 — WS-003: typecheck OK, vitest 416/416 (18 new in `truthful-shop.test.ts`), eslint 32 problems (12 errors, same as before the change),
production build OK for demo and database modes. Playwright on the demo production build: 40 passed, 1 failed, 1 skipped (Stripe placeholder).
The failure is `storefront.spec.ts` "add to cart opens the drawer", which needs a real database. New `preview.spec.ts`: 15 pages at desktop
and 375 px (label, no outside pictures, no sideways scroll). Database mode: 26/26 checks against a small read-only stand-in server.
Not checked: a real Supabase database, a real cart or checkout, the pack-price note in admin.

2026-11-30 — WS-001: typecheck OK, eslint 0 errors, vitest 398/398 (17 new in `play-basket`/`play-hit-test`), Playwright e2e 7/7 (`tests/e2e/play.spec.ts`: entry, stage, tap-add, stepped-pointer drag-add, basket qty/total, reduced-motion, mobile 375px + no overflow), build OK. The e2e webServer ran with `.env.local` Supabase set → it also exercised the real-cart mirror + the Checkout path. Demo browser (:3005): tap-add, basket subtotal (5 items = LKR 9,450), decrement/remove, "preview, not saved", mobile zero overflow. Real phone: dragging to the basket worked (Harsha, 2026-12-23). (`npx playwright install chromium` was run locally.)
2026-11-29 — PREV-01: typecheck, vitest 374/374 (3 new in `lk-date.test.ts`), build OK, eslint clean on changed files.
Local demo (:3001): PDP "Add to cart" shows the preview notice, no "Added" state; admin order + /track show the same time.

2026-11-28 — AUD-04 on local Supabase (`0033` applied): browser (:3003) as `aud01cust` — COD pickup order → cart empty
(DB + drawer); paid path via signed PayHere notify to the local webhook (fake local merchant creds) → order `paid`, cart
empty; abandoned-cart cron skips the emptied cart. typecheck, vitest 371/371 (7 new in `checkout-cart-clear.test.ts`),
build OK, eslint 0 errors on changed files. Not tested: real gateway checkout; Stripe webhook (shares `markPaid`).

2026-11-28 — AUD-03 on local Supabase (`0032` applied): SQL as customer JWT (rolled back) — editing an approved review's
body/rating un-approves it; `verified`/`author_name`/`is_approved` spoofs ignored on insert and update; staff/service edits
keep approval. Browser (dev :3002, signed out) `rainbow-gel-pens-12`: "AUD01 C." + Verified buyer badge (delivered order),
"Reviewer A." no badge; no console errors. typecheck, vitest 364/364, build OK, eslint clean on `reviews/queries.ts`.
Not browser-tested: a customer editing via the UI (no edit UI exists).

2026-11-28 — AUD-02 on local Supabase (`0031` applied): SQL as customer JWT can't change `is_blocked`/`email`/`created_at`
(name/phone still save); service role can. Browser (dev :3002) as `aud01cust` blocked mid-session: review + checkout refused
with the block message, re-sign-in refused; unblocked: profile + notification prefs save. typecheck, vitest 364/364,
build OK, eslint clean on changed files. Vote/quote/Google-callback paths not browser-tested (same helper).

2026-11-28 — AUD-01 on local Supabase (`0030` applied): anon/customer → `permission denied` on the five stock RPCs (SQL +
HTTP 42501); staff with `staff:write` can't change its own role; COD checkout in the browser OK; online attempt reserved +
released (no Stripe key); quote conversion / restock / sweep RPC sequences OK as `service_role`. typecheck, vitest
364/364, build OK (SQL-only change, no eslint target). Test customer `aud01cust@writespace.test` (creds in `.env.test.local`).

2026-11-27 — Audit: typecheck OK, vitest 364/364, eslint 12 errors / 6 warnings (pre-existing, BUG-15). SQL checks on
local Supabase in rolled-back transactions reproduced SEC-01 (anon `restock`), SEC-02, SEC-03, SEC-04.

2026-11-27 — CUST-07 on local Supabase (`0028` + `0029` applied; the local DB had restarted from an older backup without
`0028`): vitest 364/364 (9 in `review-media.test.ts`), typecheck, build, eslint clean on changed files. SQL RLS/trigger
checks and browser flow (upload 2 photos + 1 fake, approve, vote/unvote, delete with Storage cleanup, audit rows), demo
mode and 375 px — details in the plan's CUST-07 notes. Local test logins `rev07a`/`rev07b`/`rev07staff@writespace.test`
(products:write) were created; credentials in `.env.test.local`.

2026-11-27 — NEXT-004d on local Supabase (dev :3000): picker lists only the published school (draft "Test Vidyalaya" hidden);
grade option reads "Grade 3 · 2027 (4 items)"; Show this list → 3 matched, 1 not found, LKR 8,320.00; Add all to cart →
cart has A5 Dotted Notebook (A5 / Teal) ×4, Jumbo Crayons (24) ×1, Rainbow Gel Pens ×2, subtotal LKR 8,320.00 — matches the
seed rows. No console errors.

2026-11-27 — NEXT-004d: vitest 355/355 (17 in `saved-book-lists.test.ts`), typecheck, build OK; eslint clean on changed files
(12 pre-existing errors elsewhere). Browser (demo mode, :3001): no-lists state unchanged; picker loads the seed list (3 matched, "Geometry box" not found,
saved option preselected, LKR 8,320.00); Add all shows the demo-mode cart notice by design; 375 px: no horizontal scroll.
Not checked: real add-to-cart and the `items(count)` embed against local Supabase.

2026-11-27 — NEXT-004c on local Supabase (`0028` applied + seed list): vitest 347/347, typecheck, eslint, build.
Browser as `staffprod` (products:write): paste → match (2 of 3 matched, unmatched kept as text), save, copy to 2028,
duplicate school/grade/year refused with message, publish toggle, delete (items cascade); each write has its audit row.
SQL: anon/customer see published lists only, anon insert blocked by RLS. Phone width: no horizontal scroll.
Local DB had lost the `@writespace.test` staff logins; `staffprod` recreated from `.env.test.local`. Test list
"Test Vidyalaya, Kandy" (2027 draft) remains in the local DB only. `.claude/launch.json` gained a port-3002 entry
(port 3000 was used by another project).

## Next recommended task
WS-004 — safe product, price and stock saving (no dependencies), once WS-003 is closed and Harsha approves the start — see
[TASK_BACKLOG.md](TASK_BACKLOG.md). Owner-blocked items: CUST-06, CUST-09, TASK-NEXT-001d, CUST-05 OAuth client.
