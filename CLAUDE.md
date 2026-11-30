# WriteSpace.lk — Working Rules (read first)

Sri Lankan stationery e-commerce: storefront + admin dashboard.
Stack: Next.js 16 (App Router, TS strict) · Supabase (Postgres/Auth/Storage/RLS) · Stripe/PayHere
behind `PaymentProvider` · Resend · Tailwind v4 · Zod · Vitest + Playwright.

## Read order
1. This file + [TASK_BACKLOG.md](TASK_BACKLOG.md) + [PROGRESS.md](PROGRESS.md) — always; read the backlog before handling any task.
2. [docs/AUDIT_FIX_PLAN.md](docs/AUDIT_FIX_PLAN.md) — the active plan (AUD-xx; findings in [docs/AUDIT_2026-11-27.md](docs/AUDIT_2026-11-27.md));
   [docs/NEXT_FEATURES_PLAN.md](docs/NEXT_FEATURES_PLAN.md) for NEXT-/CUST- tasks. Read only the row for your task ID.
3. [docs/PROJECT_MAP.md](docs/PROJECT_MAP.md) — only when you need to find where things live.
4. [ARCHITECTURE.md](ARCHITECTURE.md) — design/data model rationale; [README.md](README.md) — setup/env.
Older plans (customer, admin) are complete; open only for history of a specific task.

## Task backlog & sequential execution
[TASK_BACKLOG.md](TASK_BACKLOG.md) is the single source of truth for ideas and task order. Read and follow it before
handling any project task. A new idea/feature/bug/improvement is **planning-only**: record it as the next `WS-xxx`
task in the pending queue, report its task ID and the updated pending count, and do **not** implement until Harsha
explicitly approves. Only one active task at a time; update a task to DONE with its verification + PR/commit on
completion, then present the next eligible task and wait. Never auto-start the next task.

## Workflow
One task per conversation; follow the global rules and `~/Harsha/Project initial docs/templates/NEW_TASK_WORKFLOW.md`.
In short: check `git status` first, touch only the task's files, run targeted checks, update
PROGRESS.md, summarise, name the next task, stop. If the kit isn't available, these lines are the rule.

## Commands
`npm run dev` · `npm run typecheck` · `npm run lint` · `npm test` (Vitest; `npx vitest run tests/unit/<file>`)
· `npm run build` · `npm run e2e` · `npm run db:push` / `db:seed` (Supabase).

## Fixed project conventions
- Money = integer minor units (LKR cents); format only at display (`src/lib/pricing/money.ts`).
- Demo mode: `hasSupabase()` serves fixtures from `src/lib/demo/data.ts` when env is absent.
- Keep DB schema in step across `supabase/migrations/*`, `seed.sql`, and `setup.sql`.
- Admin defense-in-depth: middleware gate + `requirePerm` + Postgres RLS; audit every admin write.

## Git & deploy
No commit, push, merge, branch switch or deploy without approval. Never discard uncommitted changes.
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
