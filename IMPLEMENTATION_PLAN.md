# WriteSpace.lk — Implementation Plan

> Milestone view only. Task detail and order: [TASK_BACKLOG.md](TASK_BACKLOG.md). Current state and test results: [PROGRESS.md](PROGRESS.md).
> Updated 2027-01-01.

## Current milestone: open the shop with cash on delivery only

| Step | Task | State |
|---|---|---|
| 1 | WS-003 Truthful shop | Done, merged in PR #8 |
| 2 | WS-004 Safe product, price and stock saving | Built and tested; PR #11 waits for Harsha's review |
| 2b | Production security: admin lock, fake and duplicate orders (migrations `0035`, `0036`) | Built and tested; on the same branch and pull request |
| 2c | WS-007 Password reset | Done, approved 2027-01-01; on the same branch and pull request |
| 3 | WS-005 Launch set-up safety | Partly built by 2b; not started as a task |
| 4 | WS-006 Cash order confirmation | Partly built by 2b; not started as a task |
| 5 | Database, hosting, email, domain, real products | Mostly Harsha's; see [docs/LAUNCH_BLOCKERS.md](docs/LAUNCH_BLOCKERS.md) |

## Current task: WS-004 and production security

Done:
- Stock changes go through one recorded database step; product form, inventory page and CSV import use it.
- Admin stays shut, and production shows a maintenance page, when Supabase keys are missing.
- Least-privilege database access; cash orders placed and cancelled in one step; request limits; phone check.
- The cart refuses unpublished products and switched-off options.
- Password reset for customers and admins, approved by Harsha.
- Launch documents, database scripts and tests.

Database setup approved by Harsha on 2027-01-01. The database is created and checked. Remaining, in order: Harsha sets up custom SMTP, the reset email template and the paid plans, reviews the pull request, sets the Vercel keys, then merges.

## After this task

1. WS-005, then WS-006. Each starts only when Harsha approves it. The backlog notes what is already built.
2. Launch gaps with no finished code: new-order alert for staff, and the safe `next` redirect (rest of AUD-09 in [docs/AUDIT_FIX_PLAN.md](docs/AUDIT_FIX_PLAN.md)).
3. AUD-05 to AUD-14. Parts of AUD-06, AUD-10 and AUD-12 may already be covered by step 2b, so compare with the code first.

## Dependencies and blockers

- The code needs migrations `0034`–`0036` in any Supabase database it runs against.
- Merging to `main` deploys the live site. Without the Supabase keys in Vercel it will show the maintenance page.
- Waiting for Harsha: custom SMTP, paid Supabase and Vercel plans, domain, Resend, real products, WS-002 calculator data.
