# WriteSpace.lk — Progress

> Current state only, not a diary. Per-task detail: the plan docs below + Git.
> Pre-2026-11-19 detailed log: [docs/archive/PROGRESS_2026-11-17.md](docs/archive/PROGRESS_2026-11-17.md) (read only if needed).
> **Last updated:** 2026-11-23 · **Branch:** `main` · **Last commit:** see `git log`

## Status
Storefront + admin dashboard are feature-complete and committed. Without Supabase env vars
the app runs in **demo mode** (fixtures via `hasSupabase()`); recent features were verified
against a **local Supabase** (config added in `c41f981`). Production Supabase, Stripe/PayHere
and Resend keys: **not set / unknown**. `vercel.json` exists; production deploy status: **unknown — confirm**.

## Current task
- None in progress. Uncommitted: `public/images/` (untracked).

## Completed (latest)
| Area | Tasks | Commit |
|---|---|---|
| Customer roadmap | TASK-001–010 | up to `842d5f0` |
| Admin roadmap | TASK-ADMIN-001–008 | `626c08d`, `4de2e03`, `b13711c`, `c41f981` |
| Next features | NEXT-001a (PayHere redirect), 002 COD, 003 tracking, 004a–b book list, 005 stock alerts, 006 abandoned cart, 007 gift wrap, 008 loyalty, 009 quotes, 010a–c si/ta UI | `d864a96` |
| Homepage ad section + demo images | — | `b757d3c` |
| PayHere notify webhook | NEXT-001b | 2026-11-23 (with 001c) |
| PayHere admin refunds (Merchant API; refund via the payment's own provider) | NEXT-001c | 2026-11-23 |

Details and per-task notes: [docs/NEXT_FEATURES_PLAN.md](docs/NEXT_FEATURES_PLAN.md),
[docs/ADMIN_DASHBOARD_IMPLEMENTATION_PLAN.md](docs/ADMIN_DASHBOARD_IMPLEMENTATION_PLAN.md),
[docs/CUSTOMER_ECOMMERCE_IMPLEMENTATION_PLAN.md](docs/CUSTOMER_ECOMMERCE_IMPLEMENTATION_PLAN.md).

## Pending
- TASK-NEXT-001d PayHere sandbox E2E incl. a refund (needs merchant + Business App creds).
- TASK-NEXT-004c admin saved book lists · 004d school/grade picker.
- TASK-NEXT-010d native-speaker review of si/ta strings (human task).
- Launch setup: production Supabase (run migrations `0001`–`0023` or `supabase/setup.sql`), `RESEND_API_KEY` + `ORDER_EMAIL_FROM`, payment keys, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`/`UNSUBSCRIBE_SECRET`, persistent deploy.

## Decisions
- Money = integer minor units (LKR cents); format only at display.
- Payments behind `PaymentProvider` (Stripe default; PayHere via `PAYMENT_PROVIDER=payhere`). Refunds use `payments.provider`, not the env default.
- 2026-11-23: PayHere refunds via Merchant API (`PAYHERE_APP_ID`/`PAYHERE_APP_SECRET`); always sends `amount` (partial or full).
- Admin defense in depth: middleware + `requirePerm` + RLS; every admin write audited.
- Schema kept in step across `supabase/migrations/*`, `seed.sql`, `setup.sql`.
- 2026-11-16: COD LKR 150 fee, max LKR 25,000, admin-picked districts; courier tracking manual links; book list paste-only.
- 2026-11-17: loyalty 1 pt/LKR 100, 1 pt = LKR 1, max 50%, 12-month expiry; si/ta drafted by Claude, native review before launch.

## Known issues / limitations
- Demo mode: admin writes no-op / show a toast by design.
- Cart and checkout need Supabase; not browser-checkable in demo mode.
- `/track` has no rate limiting.
- Loyalty: two simultaneous checkouts could double-spend points.
- Back-in-stock: restocks from cancelled/refunded orders don't notify.
- Invoice (B2B) orders: refunds are manual bank refunds.
- si/ta: UI strings only (product content English); system fonts.
- PayHere chargebacks (-3) are only audit-logged; order status unchanged.
- PayHere refund API has no idempotency key; a retried admin refund could double-refund at PayHere (pending `refunds` row is the only guard). Live mode needs the server IP whitelisted by PayHere support.
- Open: Stripe LKR support / day-1 gateway (ARCHITECTURE.md §12).

## Last verification
2026-11-23 — TASK-NEXT-001c: `vitest` 274/274 (incl. PayHere token/refund client with mocked fetch, provider routing in `createRefund`), typecheck, `next build` pass; eslint: 0 errors in changed files (12 pre-existing errors in unrelated pages/components).
Not verified: against the real PayHere sandbox Merchant API (needs Business App creds → 001d).

## Next recommended task
TASK-NEXT-001d — PayHere sandbox E2E (checkout → notify → admin refund); needs merchant ID/secret and a Business App ID/secret with the domain whitelisted.
