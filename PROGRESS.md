# WriteSpace.lk — Progress

> Current state only, not a diary. Per-task detail: the plan docs below + Git.
> Pre-2026-11-19 detailed log: [docs/archive/PROGRESS_2026-11-17.md](docs/archive/PROGRESS_2026-11-17.md) (read only if needed).
> **Last updated:** 2027-01-01 · **Branch:** `ws-004-safe-product-stock` · **Last commit:** see `git log`

## Status
Storefront + admin dashboard are feature-complete and committed. Without Supabase env vars
the app runs in **demo mode** (fixtures via `hasSupabase()`); recent features were verified
against a **local Supabase** (config added in `c41f981`). Production Supabase, Stripe/PayHere
and Resend keys: **not set / unknown**. `vercel.json` exists; production deploy status: **unknown — confirm**.

## Current task
- **Production security (two critical areas): finished and tested locally, 2027-01-01. Hosted database set up and checked the same day.** Owner's rules: no Supabase project, production migration, merge or deploy without Harsha's approval; merging and deploying still need approval.
  1. **Admin lock:** missing keys → 503 maintenance, never an open admin; middleware, every admin page, action and API route check permission on the server (`src/middleware.ts`, `src/lib/auth/guards.ts`, `src/lib/env.ts`). Migration `0035` = least-privilege grants and policies; staff and admins get no extra direct database access.
  2. **Fake / duplicate orders:** migration `0036` places and cancels cash orders in one transaction; signed checkout-page token (`src/lib/security/form-token.ts`), request limits (`rate-limit.ts`), Sri Lankan phone check (`src/lib/validation/phone.ts`), trap fields, max 5 cash orders a day per phone and per email. The cart also refuses unpublished products and switched-off options (`src/lib/cart/actions.ts`).
  - Side effects: deploying without all three Supabase keys shows a maintenance page on the live site; local demo admin needs `ALLOW_DEMO_ADMIN=1` with `next dev`.
  - **Approved 2027-01-01:** the 36 migrations, and Supabase Free for setup then Pro before real customer data. Harsha then chose to resume the existing `writespace` project in Sydney (`ap-southeast-2`) instead of creating one in Singapore. `nuvirahub-platform` was paused to make room (Free allows 2 active projects).
  - **Hosted project, 2027-01-01:** was empty (Postgres 17.11); all 36 migrations applied with Harsha's go-ahead and `2_verify.sql` is 14/14 true. The first admin exists. No products or orders. The site isn't connected to it, so admin sign-in is untested.
  - **Next:** custom SMTP, paid plans and Vercel keys (steps 5, 8 and 9 of [docs/PRODUCTION_DATABASE_SETUP.md](docs/PRODUCTION_DATABASE_SETUP.md)), **before** merging. Merging to `main` deploys, so the live site shows the maintenance page until the keys are set.
  - Known facts: the live site's functions run in `iad1` (US East) until this branch is merged (`vercel.json` now sets `syd1`, next to the database); the Vercel plan is Hobby (non-commercial only); `writespace.lk` is not in DNS yet; about $45/month for Supabase Pro + Vercel Pro before tax and usage. Still open: no MFA, no new-order alert for staff, bot service (BotID) only testable on a deployed preview.
- **Password reset (the reset half of AUD-09): REVIEW, waiting for Harsha.** Built 2027-01-01 on the WS-004 branch at Harsha's request. `/forgot-password` → email → `/reset-password#token_hash=…` → new password → signed out everywhere → sign in. Code: `src/lib/auth/reset-actions.ts`, `password-reset.ts`, `src/components/auth/reset-password-form.tsx`, `supabase/templates/recovery.html`. The token sits after `#`, so it never reaches a server log, and opening the link doesn't use it up. Replies and their timing are the same whether or not an account exists. Tested on local Supabase: 21 browser checks (one-off script), unit tests in `tests/unit/password-reset.test.ts`. **The hosted project needs the email template and custom SMTP first** (step 5 of the setup guide).
- **WS-004** (safe product, price and stock saving): built on branch `ws-004-safe-product-stock` 2027-01-01, PR open. Needs migration `0034`. Checked on local Supabase 2027-01-01. Details: [TASK_BACKLOG.md](TASK_BACKLOG.md) WS-004.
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
- Launch setup: follow [docs/PRODUCTION_DATABASE_SETUP.md](docs/PRODUCTION_DATABASE_SETUP.md) (migrations only, never `setup.sql`/`seed.sql`); open blockers in [docs/LAUNCH_BLOCKERS.md](docs/LAUNCH_BLOCKERS.md).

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
- Back-in-stock: restocks from cancelled/refunded orders don't notify.
- Invoice (B2B) orders: refunds are manual bank refunds.
- si/ta: UI strings only (product content English); system fonts.
- Guest → account: no loyalty points for orders attached after the fact; local Supabase has email confirmations off, so the "check your inbox" path is unit/SQL-tested only.
- Google sign-in: production must allow `https://writespace.lk/**` and `https://www.writespace.lk/**` as redirect URLs, or Supabase falls back to the Site URL.
- Blocking is checked per action; an already signed-in blocked customer keeps browsing until their next guarded action. Guest quotes/checkout stay open to anyone (by design).
- Reviews: `verified` and `author_name` are fixed at insert (a later purchase or name change doesn't update them; reviews written before `0032` were backfilled). Photo uploads abandoned before finalising stay in the bucket until the review is deleted.
- Product images: all `public/images/*.jpg` are unrelated stock photos (seed + demo use them / Picsum); real photos task pending.
- si/ta: homepage section labels are hard-coded English; stats band numbers are hard-coded marketing claims (unconfirmed).
- PayHere chargebacks (-3) are only audit-logged; order status unchanged.
- PayHere refund API has no idempotency key; a retried admin refund could double-refund at PayHere (pending `refunds` row is the only guard). Live mode needs the server IP whitelisted by PayHere support.
- Open: Stripe LKR support / day-1 gateway (ARCHITECTURE.md §12).

## Last verification
2027-01-01 — Production security (admin lock, `0035`, `0036`, order protection). Run again with `npm test`, `npm run test:db`, `npm run typecheck`, `npm run build`.
| Check | Result |
|---|---|
| App tests (`npm test`) | 569/569 pass |
| Database tests (`npm run test:db`, throwaway local Postgres 15, all 36 migrations) | 176/176 pass |
| Sabotage check: broad grants, no cart lock, no phone lock (on a copy) | all three caught (11, 2, 2 failures) |
| Type check | OK |
| ESLint on changed files | 0 errors, 18 warnings |
| Production build | OK |
| `setup.sql` builds from empty (local/demo copy) | OK, 37 tables, same as the migrations |

- **Access** (`tests/db/access.sh`, old and new Supabase default grants): signed-out, customer, staff with every permission, admin and server key tested separately; drafts, staff notes, roles and account locks hidden; audit log add-only; first-admin and production check scripts.
- **Orders** (`tests/db/orders.sh`): 30 clicks at once → 1 order; same cart from 20 tabs → 1; 40 shoppers for 10 items → 10 orders, stock 0, never negative; staff stock cuts during 30 orders all add up; a failure at any step leaves no order and stock unchanged; 20 cancels at once restock once; phone, email and request limits hold under load.
- **App:** `admin-lockdown`, `admin-authorization`, `admin-guards`, `order-protection`, `form-limits`, `cash-only-checkout`, `truthful-results`, `quote-order` in `tests/unit/`.
- **Production builds (`next start`):** no keys → `/admin` and `/api/admin/*` 503, also with `ALLOW_DEMO_ADMIN=1`; `VERCEL_ENV=production` without keys → whole site 503. With local keys → signed out 307/401, customer sent home/403.
- **Local Supabase (`0034`–`0036` applied):** `2_verify.sql` all true except row 12 (test data present). Browser: two tabs ordering at once → 1 order; bad phone and draft product refused; a product page opened before the order and saved after it kept the sale (200 − 1 + 5 = 204); two cancels at once restocked once. Test data removed.
- **Local Supabase history:** `0031` and `0032` are in effect but missing from its migration list, so `supabase db push --local` would list them as pending.
- **Empty local Supabase database (Postgres 15):** all 36 migrations applied, 14/14 rows of `2_verify.sql` true. The first-admin script hung in that rehearsal and Docker stopped before the cause was found; it passes in `npm run test:db`.
- **Not tested:** the shop running against the hosted project, a deployed site, real email sending.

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
Harsha: review the WS-004 pull request and set up custom SMTP, the paid plans and the Vercel keys (steps 5, 8 and 9 of the setup guide). Merge last.
After that: AUD-05 onwards in [docs/AUDIT_FIX_PLAN.md](docs/AUDIT_FIX_PLAN.md). Owner-blocked: CUST-06, CUST-09, TASK-NEXT-001d, CUST-05 OAuth client.
