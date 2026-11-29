# WriteSpace.lk

Online stationery store (kids + adults) — motion-rich storefront + full admin dashboard.
Next.js (App Router) · Supabase · Stripe (PayHere-ready) · Tailwind + shadcn/ui.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full design.

## Local setup

1. Install deps:
   ```bash
   npm install
   ```
2. Create a Supabase project (free tier), then copy env:
   ```bash
   cp .env.example .env
   ```
   Fill in the Supabase URL + keys, Stripe test keys, and Resend key.
3. Apply the database schema and seed data:
   ```bash
   # with the Supabase CLI linked to your project
   supabase db push                 # runs migrations in supabase/migrations
   npm run db:seed                  # loads sample products
   ```
   (Or paste the SQL files from `supabase/migrations/` then `supabase/seed.sql`
   into the Supabase SQL editor, in order.)
4. Run the dev server:
   ```bash
   npm run dev
   ```

## Stripe webhook (local)

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```
Copy the printed signing secret into `STRIPE_WEBHOOK_SECRET`.

## Deployment (Vercel)

Production is hosted on **Vercel** and deployed automatically from GitHub.
No manual CLI deploys, no deploy hooks, no force pushes.

- **Production URL:** https://write-space-lk.vercel.app
- **Vercel project:** `write-space-lk` (team `nuvira2`)
- **GitHub repo:** `harshawalisundara97/writespace.lk`
- **Production branch:** `main`

### Feature branch → PR → Preview → Approval → Merge → Production

1. Branch off `main`: `git switch -c feat/<name>`.
2. Implement the change, then run the local gate:
   ```bash
   npm run typecheck && npm run lint && npm test && npm run build
   ```
3. Commit only the files for that task; push the branch.
4. Open a Pull Request targeting `main`.
5. Two checks must pass on the PR:
   - **CI** (GitHub Actions, `.github/workflows/ci.yml`) — typecheck, lint, unit tests.
   - **Vercel** — builds and publishes a **Preview deployment**; its preview URL
     is posted as a check / PR comment for review.
6. Review the Preview deployment.
7. Merge **only after approval**. On merge to `main`, Vercel automatically builds
   and deploys the merged commit to production.

Environment variables and secrets live in the **Vercel project settings**
(Settings → Environment Variables) — never commit them. The Stripe webhook
points at `https://write-space-lk.vercel.app/api/webhooks/stripe`. The
abandoned-cart sweep runs via the Vercel Cron declared in `vercel.json`.

### Verify a deployment

- **Vercel dashboard → Deployments:** the newest `main` deployment should be
  **Ready** and tagged *Production*, labelled with the `main` commit SHA it built.
- **Live check:** `https://write-space-lk.vercel.app` returns HTTP 200 with a
  `server: Vercel` header; confirm the homepage and affected pages reflect the
  merged change.

### Troubleshoot a failed deployment

1. Open the failed deployment in Vercel and read the **Build Logs**.
2. Most failures are a missing/renamed **environment variable**, or a build error
   that also fails `npm run build` locally — reproduce locally first.
3. A red **CI** check (types/lint/tests) blocks merge independently of Vercel —
   fix it and push to the same branch.
4. Never patch production with a manual `vercel --prod` deploy or a force push to
   `main`; push the fix through a PR and let the merge redeploy.

## Scripts

| Script | What |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run e2e` | Playwright E2E |

## Money

All amounts are stored and computed as **integer minor units** (LKR cents).
Formatting happens only at display via `src/lib/pricing/money.ts`.
