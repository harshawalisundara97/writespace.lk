# WriteSpace.lk — Handover

For a new Claude account with no earlier conversation. Written 2027-01-01.

## 1. Project
Sri Lankan stationery shop: storefront and admin dashboard. Next.js 16, TypeScript, Supabase, Resend, Tailwind v4, Vitest, Playwright.
Online payment (Stripe or PayHere) is built but off. The plan is to open with cash on delivery only. The owner is Harsha.

## 2–4. Where the work is

| | |
|---|---|
| Repository | https://github.com/harshawalisundara97/writespace.lk |
| Branch | `ws-004-safe-product-stock` |
| Pull request | https://github.com/harshawalisundara97/writespace.lk/pull/11 (into `main`, open) |
| Latest code commit | `c6b5306` (password reset). Commits after it change only documents |

## 5. Status
WS-004 and the production security work are **finished and tested locally**. Nothing is merged or deployed. They wait for Harsha.
Password reset (WS-007) is **done**: Harsha approved it on 2027-01-01. Pull request 11 stays open for the remaining production-readiness work.
Harsha approved the database setup on 2027-01-01: the 36 migrations, and Supabase Free for setup then Pro before real customer data.
The hosted project is the existing `writespace` in Sydney (`ap-southeast-2`), resumed by Harsha's choice instead of a new one in Singapore. All 36 migrations are applied and its 14 checks pass (2027-01-01). It has its first admin, but no products or orders, and the site isn't connected to it. The live site still runs the old code with sample data.

## 6. Done in the last session
- Found no uncommitted code: the earlier work was committed (`1370b7f`) but not pushed, with four steps open in `PROGRESS.md`.
- The cart now refuses draft products and switched-off options, one at a time or several at once.
- Brought the database setup guide and launch blockers up to date with migrations `0035` and `0036`.
- Checked the admin lock on production builds, with and without keys.
- Applied `0034`–`0036` to the local Supabase and tested a cash order in a browser. Removed the test data.
- Corrected the backlog: WS-003 is done; WS-005 and WS-006 are partly built.

## 7. Files changed in the last session
- Created: `tests/unit/cart-for-sale.test.ts`, `HANDOVER.md`, `IMPLEMENTATION_PLAN.md`
- Modified: `src/lib/cart/actions.ts`, `PROGRESS.md`, `TASK_BACKLOG.md`, `docs/LAUNCH_BLOCKERS.md`, `docs/PRODUCTION_DATABASE_SETUP.md`, `docs/PROJECT_MAP.md`
- Deleted: none

`git diff --stat origin/main...HEAD` lists everything in the pull request.

## 8. Tests run on 2027-01-01

| Check | Result |
|---|---|
| `npm test` | 582 passed |
| `npm run test:db` | 176 passed |
| `npm run typecheck` | Passed |
| ESLint on changed files | 0 errors, 18 warnings |
| `npm run build` | Passed |
| Browser password reset check on local Supabase | 21 of 21 passed (one-off script, not in the repository) |
| Browser order and admin check on local Supabase | 18 of 18 passed (one-off script, not in the repository) |

Details are in `PROGRESS.md`, "Last verification". **Not tested:** the shop running against the hosted project, a deployed site, real email. `npm run e2e` was not run in this session.

## 9. Known issues and blockers
- **Merging to `main` deploys the live site.** Without the Supabase keys in Vercel, visitors will see a maintenance page instead of the preview.
- Password reset links won't work on the hosted project until its email template and custom SMTP are set (step 5 of the setup guide).
- No two-step sign-in, no alert to staff about new orders.
- On Harsha's computer, the local Supabase has the changes from `0031` and `0032` but doesn't list them as applied.
- Playwright's own browser isn't installed there for the current version. `npx playwright install chromium` fixes that (a download, so ask first).
- Full lists: `docs/LAUNCH_BLOCKERS.md`, and "Known issues" in `PROGRESS.md`.

## 10. Pending tasks
WS-004 review, then WS-005, WS-006 and WS-002 (waits for client data). Then AUD-05 to AUD-14. Order and detail: `TASK_BACKLOG.md`.

## 11. Exact next task
**Help Harsha finish custom SMTP, the reset email template, the paid plans and the Vercel keys for the `writespace` Supabase project, then review and merge pull request 11, in that order.** There is no code to write for this. Harsha creates accounts, enters passwords and pays.
The next coding task is **WS-005, Launch set-up safety and cash-only setting**. Don't start it until Harsha says so.

## 12. How to continue
1. `git fetch`, check out `ws-004-safe-product-stock`, and confirm it matches GitHub and the pull request's checks pass.
2. Ask Harsha to review. Fix review comments on this same branch.
3. Steps 1 to 7 of `docs/PRODUCTION_DATABASE_SETUP.md` are done, except custom SMTP and the reset email template. Continue with those and step 8. Any change to the hosted project needs Harsha's go-ahead.
4. Merge only after the Vercel keys are set, because merging deploys (section 9). Merging needs Harsha's own go-ahead.
5. After the merge, close WS-004 in `TASK_BACKLOG.md` and present WS-005.
6. When WS-005 is approved: branch from the updated `origin/main`, read its entry, and compare each step with the code first, as online payment is already hidden and refused without keys.
   Start with its step 1, the check that the migrations and `setup.sql` build the same database. What is left is mainly `setup.sql` sample data, one site-address helper, the admin switch for online payment, express delivery off by default, and the quote link when cash isn't possible.

## 13. Setup
- Node 22 was used. Run `npm ci`. Database tests need Postgres 15+ programs; the local Supabase needs Docker.
- Variables are listed in `.env.example`, and by launch stage in `docs/PRODUCTION_DATABASE_SETUP.md`. Values are never in the repository.
- **No Supabase:** the storefront shows sample products. For the sample admin, set `ALLOW_DEMO_ADMIN=1` with `npm run dev`.
- **Local Supabase:** `npx supabase start`, then `npx supabase status` shows the local address and keys. Put them in `.env.local` (ignored by Git) as `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Harsha's computer has no `.env.local` at the moment.

## 14. Decisions and rules
- Nothing is committed, pushed, merged or deployed without Harsha's approval. One task at a time; new ideas go in the backlog first.
- Start new work from GitHub `main`; local `main` can be behind. Never merge `wip/gap-analysis-handoff`.
- Never run `supabase/setup.sql` or `supabase/seed.sql` on production. Schema changes are new numbered migrations, copied into `setup.sql`.
- All staff work goes through the server. Staff have no extra direct database access. A new table needs its own access grants (see `0035`).
- Money is stored as whole cents. Stock changes only through the database functions, never by overwriting a number.
- Cash orders are limited to 5 a day per phone and per email. WS-006 suggested 2 unconfirmed orders instead; Harsha to decide.
- `.claude/worktrees/play-premium` is a separate checkout for pull request 10. Leave it alone and don't commit it.

## 15. Commands

```bash
git fetch && git checkout ws-004-safe-product-stock && git status
```
```bash
npm ci
```
```bash
npm run dev
```
```bash
npm run typecheck && npm test && npm run test:db && npm run build
```
