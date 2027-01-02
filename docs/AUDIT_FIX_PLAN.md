# WriteSpace.lk — Audit Fix Plan

Fixes for [AUDIT_2026-11-27.md](AUDIT_2026-11-27.md) (finding IDs refer to it). One task per conversation;
stop after each and await approval. Status: ☐ todo · ◐ partial · ☑ done · ⛔ blocked.

## Definition of done (every task)
- `npm run typecheck`, `npm test` (new/updated unit tests for the rule changed), `npm run build`; eslint clean on changed files.
- Schema changes: new migration `0030_…` onward, mirrored in `supabase/setup.sql` (and `seed.sql` if seed data changes);
  applied to local Supabase; RLS/grant behaviour checked with SQL as `anon` / `authenticated` (in `begin … rollback`).
- Browser check on local Supabase for user-facing changes, incl. 375 px width; no console errors.
- Admin writes audited; demo mode still renders (no Supabase env) and admin writes no-op.
- PROGRESS.md + this file updated (status, verification, decisions).

## Order
Security-critical first, then money/stock integrity, then account flows, then the rest.

| Task | Title | Fixes | Depends on | Status |
|---|---|---|---|---|
| AUD-01 | Lock down RPC grants + staff self-promotion | SEC-01, SEC-02 | — | ☑ 2026-11-28 (committed) |
| AUD-02 | Customer row guard + enforce blocking | SEC-03, SEC-05 | — | ☑ 2026-11-28 (committed) |
| AUD-03 | Review edit re-moderation + verified-buyer flag | SEC-04, BUG-12, IMP-06 (display name) | — | ☑ 2026-11-28 (committed) |
| AUD-04 | Clear cart after order + checkout insert errors | BUG-01, BUG-09 | — | ☑ 2026-11-28 (committed) |
| AUD-05 | Reservation sweep cron + late-payment handling | BUG-02, BUG-06, IMP-04, IMP-06 (orphan photos) | AUD-01 | ☐ |
| AUD-06 | Refund integrity + admin cancel stock | BUG-05, SEC-08, BUG-07, BUG-14 (alerts on restock) | AUD-01 | ☐ |
| AUD-07 | Promotion usage limits | BUG-03 | AUD-04 | ☐ |
| AUD-08 | Purchasable-only cart + loyalty debit lock | BUG-08, BUG-13 | AUD-01 | ☐ |
| AUD-09 | Password reset flow + safe `next` redirect | BUG-04, SEC-06 | — | ☐ Reset half done 2027-01-01 (WS-007, PR #11). `next` redirect still open |
| AUD-10 | Rate limiting for public endpoints | SEC-07, SEC-14 | — | ☐ |
| AUD-11 | Admin reports/stats via SQL aggregates + pagination | BUG-10, IMP-02, SEC-12 | — | ☐ |
| AUD-12 | Hardening: headers, bucket limits, read perms, demo fail-safe, proxy rename | SEC-09, SEC-10, SEC-11, SEC-13, IMP-03 | — | ☐ |
| AUD-13 | Newsletter persistence (owner decision) | BUG-11 | owner: store or hide? | ⛔ |
| AUD-14 | Lint clean-up, images, small fixes | BUG-15, IMP-01, IMP-05, BUG-14 (chargeback flag) | — | ☐ |
| PREV-01 | Live-preview fixes: demo add-to-cart notice, Sri Lanka times, reminder link | live-site audit 2026-11-28 | — | ☑ 2026-11-29 (branch `fix/prev-01-live-preview`, PR pending) |

## Tasks

**AUD-01 — RPC grants + staff self-promotion.** Migration `0030_lock_rpc_grants.sql`: `revoke all … from public, anon,
authenticated` + `grant execute … to service_role` on `reserve_stock`, `release_stock`, `commit_stock`, `restock`,
`sweep_expired_reservations`; replace `admin_manage_admins` with an `is_admin_role()`-only policy.
Done when: as `anon`/customer the RPCs fail with permission denied; staff with `staff:write` can't update its own
`role` via SQL; checkout (COD + online), refund restock and quote conversion still work locally.
*Done 2026-11-28 (committed):* `supabase/migrations/0030_lock_rpc_grants.sql`, mirrored in `setup.sql`, applied locally.
Verified: anon + customer get `permission denied` on all five RPCs (SQL and HTTP `/rest/v1/rpc/*` with the anon key → 42501);
staff given `staff:write` updates 0 rows on its own `role` and can't insert into `admin_users`; admin JWT can still update.
Browser as new test customer `aud01cust@writespace.test` (password in `.env.test.local`): COD order WS-20261128-3458
placed (ledger reservation −1 → order_decrement −1); online attempt reserved then released (no Stripe key locally → order
cancelled). Quote conversion (reserve → commit), refund/cancel restock and reserve → release, sweep: run as `service_role`
(the app's admin client) in a rolled-back transaction — no admin browser login was available; gateway refunds untested.

**AUD-02 — Customer guard + blocking.** Trigger pinning `is_blocked`, `email`, `id`, `created_at` on customer
self-update (service role/admin pass). Enforce `is_blocked` in `createCheckout`, `submitReview`, `toggleHelpfulVote`,
`requestQuote`, and on sign-in (sign out + message). Done when: SQL shows a customer can't unblock or change email;
a blocked test customer can't check out/review in the browser; profile + notification prefs still save.
*Done 2026-11-28 (committed):* `supabase/migrations/0031_customer_guard.sql` (`customers_guard_self_update`, same
bypass rules as the reviews guard: service role, `is_admin()`, nested triggers), appended to `setup.sql`, applied locally.
App: `src/lib/auth/blocked.ts` (`isCustomerBlocked`, service-role read) used in `createCheckout`, `submitReview`,
`toggleHelpfulVote`, `requestQuote`, `signIn` and `/auth/callback` (signs out; `/login?error=blocked` banner).
Verified: SQL as the customer JWT → `is_blocked`, `email`, `created_at` unchanged while `full_name`/`phone` saved;
service role can still unblock. Browser as `aud01cust` (blocked via SQL mid-session): review and pickup checkout refused
with the message, no review row; re-sign-in refused, no auth cookie. Unblocked: profile + notification prefs saved.
Not browser-tested: helpful vote, quote request, Google callback (same helper; OAuth client not set up). A blocked
customer can still request a quote as a signed-out guest (no account link) — by design. Test customer restored unblocked.

**AUD-03 — Reviews.** Guard resets `is_approved` when a customer changes body/title/rating; `verified` computed from a
delivered/paid order containing the product (column set on insert, server-side); store `author_name` on insert.
Done when: SQL edit of an approved review un-approves it; badge only on real purchases; names show instead of "Verified buyer".
*Done 2026-11-28 (committed):* `supabase/migrations/0032_review_integrity.sql`, mirrored in `setup.sql`, applied locally.
Columns `reviews.verified` + `author_name` set by a before-insert trigger (paid/fulfilled/shipped/delivered order with the
product; name stored as "First L."); customer updates pin both, and a rating/title/body change sets `is_approved = false`.
Two extras found while testing: new `rev_read_own` select policy (without it the un-approving edit failed RLS), and a
customer insert can no longer set `is_approved`/`helpful_count` (self-publish via REST). `getProductReviews` reads the
stored fields (fallback "Customer"). Verified: SQL as customer JWT (rolled back) — approved review edited → unapproved;
spoofed `verified`/`author_name`/`is_approved` ignored; service role edits keep approval; anon can't call
`review_is_verified_purchase`. Browser (signed out, :3002) on `rainbow-gel-pens-12`: "AUD01 C." with the badge, "Reviewer A."
without. Local data changed: order WS-20261128-3458 set to `delivered`, two approved "AUD-03 …" test reviews.

**AUD-04 — Cart clear + checkout errors.** Store `cart_id` on the order (migration) or resolve it in checkout; delete
cart items after COD placement and in `markPaid`; check `order_items`/`payments` insert errors (release + cancel).
Done when: after COD and a paid order the cart is empty; abandoned-cart cron skips it; unit tests cover the failure path.
*Done 2026-11-28 (committed):* `supabase/migrations/0033_order_cart_link.sql` (`orders.cart_id`, FK `on delete set null`,
index), appended to `setup.sql`, applied locally. `createCheckout` stores the visitor's cart (`getCartId`); new
`src/lib/cart/clear.ts` deletes only the purchased variants from that cart (items added later stay) — called after COD
commit and in `markPaid`. `order_items` / online `payments` insert errors now release the hold, cancel the order (points
credited back by the 0021 trigger) and return an error before the gateway is called; COD inserts its payment row before
`commit_stock` so a failure is still a plain release. Tests: `tests/unit/checkout-cart-clear.test.ts` (7; fake-db gained `.in()`).
Verified: browser (:3003) as `aud01cust` — COD pickup order WS-20261128-2233 → `cart_id` set, cart 0 items, drawer
"Your cart is empty". Paid: pending online order for the re-filled cart built in SQL + signed PayHere notify to the local
webhook (temporary fake merchant id/secret, dev server only) → `paid`, payment `succeeded`, cart 0 items. Cron with the
cart backdated 2 days → skipped (no `reminder_sent_at`). Not tested: a real gateway checkout (no keys); Stripe webhook
(same `markPaid`). Local data changed: orders WS-20261128-2233 (COD) and WS-AUD04-PAID (paid); the cron run stamped
reminders on 2 other local test carts. Noticed: the reminder email links to `/cart`, which 404s (cart is a drawer) — not fixed.

**AUD-05 — Sweep + late payments.** `/api/cron/release-holds` (CRON_SECRET, `timingSafeEqual`) calling
`sweep_expired_reservations`, added to `vercel.json` (check plan limits for frequency); `markPaid` on a `cancelled`
order audits `payment.late_after_cancel` and emails staff; Stripe webhook deletes its event row on error and checks
amount/currency; sweep also removes unfinalised review uploads older than a day. Done when: an expired pending order is
cancelled and its stock released locally; webhook retry after an error is processed.

**AUD-06 — Refunds + cancel.** Refunds: allowed statuses only, cumulative cap (sum of non-failed refunds), full when
cumulative = total, per-line restock quantities (UI), per-order lock (conditional insert or advisory lock RPC).
Cancel of a pending online order releases the hold; paid online orders need a refund before cancel. Back-in-stock
notifier runs after restocks. Done when: unit tests for the caps; a second partial over the remainder is refused in the
browser; audit rows present.

**AUD-07 — Promotion limits.** Write `promotion_redemptions` when an order is placed/paid; load global + per-customer
counts into `computeTotals` (checkout + cart summary); remove on cancel/expiry. Done when: a `usage_limit = 1` code
works once, then is refused, locally.

**AUD-08 — Purchasable cart + loyalty lock.** Filter `published` + `is_active` in `getCartLines`, `addToCart`,
`addManyToCart`; SQL function `redeem_loyalty_points(customer, order, points)` with advisory lock + balance check.
Done when: a drafted product drops out of the cart; two parallel redemptions can't overspend (SQL test).

**AUD-09 — Password reset + redirect.** `/auth/reset` page (code exchange + `updateUser`), `redirectTo` pointing to it;
login form uses `safeNextPath`. Done when: reset email (Inbucket, local) → new password → sign-in works; `?next=https://x`
lands on the default page.

**AUD-10 — Rate limiting.** One small limiter (Postgres table + RPC, or Upstash if the owner prefers) for `/track`,
`/api/contact`, `requestStockAlert`, `matchBookList`, sign-in and password reset; gate `/api/email-preview` to
non-production. Done when: unit tests for the limiter; the N+1th request in the window is refused with a friendly message.

**AUD-11 — Admin aggregates.** SQL RPCs/views for sales report, dashboard KPIs/top sellers and per-customer stats
(service role only); pagination for orders/customers; escape admin search terms. Done when: numbers match the old
code on seed data; >1000 synthetic orders give correct totals locally.

**AUD-12 — Hardening.** `headers()` (frame-ancestors/X-Frame-Options, HSTS, nosniff, Referrer-Policy);
`product-images` bucket MIME + size limits and byte sniffing in `uploadProductImage`; `orders:write` for invoices,
`products:write` for export; refuse demo mode in production unless `DEMO_MODE=1`; rename `middleware.ts` → `proxy.ts`.
Done when: headers seen in responses; SVG upload refused; staff without perms get 403; build OK.

**AUD-13 — Newsletter (blocked).** Owner decides: persist (subscribers table / `marketing_email_opt_in` with double
opt-in) or remove the form. Until then nothing changes.

**AUD-14 — Clean-up.** Fix the 12 lint errors (incl. `Date.now()` in `product-card`); `next/image` + `remotePatterns`
and `alt` for product images; log ids in bulk product audit; zod for `updateProfile`; flag order + email staff on PayHere
chargeback. Done when: `npx eslint src` has 0 errors; images lazy-load; 375 px check.

**PREV-01 — Live-preview fixes (from the 2026-11-28 live-site audit).** *Done 2026-11-29; committed on branch `fix/prev-01-live-preview` 2026-11-30 (PR pending).*
- Add to cart: `CartProvider` takes `cartEnabled` (`hasSupabase()`, from `layout.tsx`); a failed single-item add shows a
  bottom notice (demo: "Preview only: the cart isn't switched on yet, so nothing was added."; live: the server's error),
  and the fly-to-cart dot is skipped in demo. Server actions unchanged; covers product page, product card, quick view, drawer.
- Times: `src/lib/format/date.ts` (`LK_TIME_ZONE`, `lkFormat`, `formatLkDate`, `formatLkDateTime`); 18 display call sites
  now format in Asia/Colombo (server pages used UTC on Vercel, client pages the viewer's clock). Stored timestamps unchanged.
  Test `tests/unit/lk-date.test.ts` (passes under UTC and America/New_York).
- Abandoned-cart email links to `/checkout` (no `/cart` route; cart is a drawer).
Verified: typecheck, vitest 374/374, build, eslint clean on changed files; local demo (:3001) — PDP add shows the notice,
admin order and /track both show 09:06 for the same demo order. Not verified: the reminder email itself (needs Supabase +
Resend), a signed-out customer opening `/checkout` from the email sees an empty cart until they sign in.
Follow-ups (no code yet): product photos (real-photo task pending; all `public/images/*.jpg` are unrelated stock photos);
homepage labels not in `dictionaries.ts` stay English in si/ta ("Shop now", "Shop by category", "View all", "Deals of the
day", stats labels); stats band hard-codes "12000+ customers / 500+ products / 48h / 4.8★" — confirm with the owner;
dashboard day buckets may still group by UTC day (not checked).
