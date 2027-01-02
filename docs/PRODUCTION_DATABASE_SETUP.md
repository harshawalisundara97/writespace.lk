# Production database setup

For the real shop. Written 2027-01-01. **Steps 1 to 4 are done on the hosted `writespace` project (2027-01-01), and so are 5 (except custom SMTP) and 6. Continue with custom SMTP, then step 8.**
What still blocks launch is in [LAUNCH_BLOCKERS.md](LAUNCH_BLOCKERS.md).

**Never run on production:** `supabase/seed.sql`, `supabase/setup.sql` (sample products, fake orders), `supabase db reset`,
`supabase db push --include-seed`, `npm run db:seed`, or `supabase config push` (the local config turns email confirmation off).

## Decisions before creating the project

| Setting | Use | Why |
|---|---|---|
| Region | **Sydney, `ap-southeast-2`** (the existing `writespace` project) | Harsha's choice. It can't be changed later. See [Region](#region). |
| Plan | Free to set up and check; **Pro before any real customer data** | Free projects pause after about a week of low activity and have no automatic backups. Pro is $25 a month. |
| "Automatically expose new tables" | Off | Migration 0035 grants exactly what the app needs. It also works if this is left on. |
| Database password | Generated, in a password manager | Needed once, when applying the migrations. Never put it in Vercel or chat. |

## Steps

Do steps 1 to 7 **before** merging to `main`. Merging deploys the live site, and without the Supabase variables it shows a maintenance page.

1. **Create** an empty project with the settings above. Don't add tables by hand. *(Done: `writespace`, resumed 2027-01-01.)*
2. **Check it is empty.** In the SQL Editor run [1_check_empty.sql](../supabase/production/1_check_empty.sql). All rows must be `true`. *(Checked 2027-01-01: empty, Postgres 17.11.)*
3. **Apply the migrations** from a clean checkout of the reviewed `ws-004-safe-product-stock` branch (pull request 11), or of `main` for later changes. The second-to-last command only lists what would run: expect exactly `0001` to `0036`.

   ```bash
   npx supabase login
   ```
   ```bash
   npx supabase db push --remote=yjkcrqkumxttgvnzgypg --dry-run
   ```
   ```bash
   npx supabase db push --remote=yjkcrqkumxttgvnzgypg
   ```

   `yjkcrqkumxttgvnzgypg` is the `writespace` project. **Without `--remote`, this tool (3.8.0) uses the local database.** If it asks for the database password, type it in the terminal only.

   If one fails, stop. Earlier migrations stay applied, so fix the cause before running it again. On a project with no data yet, starting over with a new project is simplest.
4. **Verify.** Run [2_verify.sql](../supabase/production/2_verify.sql). All 14 rows must be `true`. *(Done 2027-01-01: 14 of 14.)* From a terminal: `npx supabase db query --remote=yjkcrqkumxttgvnzgypg --read-only --file supabase/production/2_verify.sql`. Row 12 turns `false` once you add products.
5. **Set up sign-in** (Supabase → Authentication). *(Done 2027-01-01: confirm email on, minimum length 8, Site URL `https://write-space-lk.vercel.app` and its `/**` redirect. Change both addresses when the domain is ready. Still to do: custom SMTP, the reset password template, and leaked-password protection, which needs Pro.)*
   - **Confirm email: on.** This is essential: with it off, anyone could register a customer's address and receive their guest orders.
   - Minimum password length 8 or more, and leaked-password protection if your plan has it.
   - Site URL: the real address. Redirect URLs: that address followed by `/**`.
   - Custom SMTP (for example Resend). Supabase's built-in email is only meant for testing. Turn off click tracking, so reset links aren't rewritten.
   - **Reset password template** (Emails → Reset password): subject `Reset your WriteSpace password`, body pasted from [recovery.html](../supabase/templates/recovery.html). The reset page needs this link; Supabase's default one doesn't work with it. Keep the email link expiry at 3600 seconds, as the email says one hour.
6. **Create the first admin.** *(Done 2027-01-01.)* Add the owner under Authentication → Users with a strong, unique password. Then run [3_first_admin.sql](../supabase/production/3_first_admin.sql) with that email. It refuses if an admin already exists or the email isn't verified. Add everyone else from Admin → Staff.
7. **Keep this computer unlinked.** The commands above name the project each time, so don't run `supabase link`. That way no everyday command can reach production by accident.
8. **Move to paid plans:** Supabase Pro, with its spend cap left on, and Vercel Pro. Supabase must be on Pro before real customer data goes in, and ideally before the real catalogue.
9. **Deploy:** set the [Vercel variables](#vercel-variables) for Production, then merge. Check that the shop, sign-in and `/admin` work.
10. **Before opening,** in Admin: add categories, products and stock; set delivery fees, support email, phone and address; then turn on cash on delivery. It is **off** until you do, and checkout takes no orders.

Every later schema change is a new numbered migration, applied with step 3. A migration that adds a table must also grant access to it, as 0035 does.

## Migration review

Run all of them, in number order. None contains products, customers, orders, reviews or logins.

| # | What it does | Notes |
|---|---|---|
| 0001 | Core tables, order/payment/stock types, settings row, account trigger | Inserts one settings row |
| 0002 | Row level security and policies | Needs 0001 |
| 0003 | Stock reserve, release, commit, restock | Callable by anyone until 0030 |
| 0004 | Product photo bucket (public read) | |
| 0005 | Shop contact and social fields | |
| 0006 | Wishlists | |
| 0007 | Product specifications | |
| 0008 | Bundles | |
| 0009 | Bulk price tiers | |
| 0010 | Delivery method on orders | |
| 0011 | Saved addresses | |
| 0012 | Delivery settings | |
| 0013 | Audit log for admins only | Tightens 0002 |
| 0014 | Cash on delivery settings, order payment method | Off by default |
| 0015 | Courier tracking | |
| 0016 | Back-in-stock alerts | |
| 0017 | Cart reminder tracking | |
| 0018 | Gift wrap | Off by default |
| 0019 | Loyalty points | Off by default |
| 0020 | Business quotes | |
| 0021 | Return points when an order is cancelled | |
| 0022 | Secret link for quotes | |
| 0023 | Quote to invoice order | Adds `invoice` as a payment method |
| 0024 | Search synonyms and missed searches | Inserts 25 search words. Real reference data, not samples; the Sinhala and Tamil words need a native speaker's check |
| 0025 | Frequently bought together | |
| 0026 | Attach guest orders to verified accounts | Only safe with Confirm email on |
| 0027 | Notification preferences | |
| 0028 | School book lists | |
| 0029 | Review photos and votes, private bucket | |
| 0030 | Closes stock functions to the public; only admins manage admins | **Security fix: never stop before this one** |
| 0031 | Customers can't unblock themselves or change their stored email | Security fix |
| 0032 | Reviews can't self-approve or fake "verified" | Security fix; its update affects 0 rows on an empty database |
| 0033 | Links orders to carts | |
| 0034 | Safe stock adjustments | |
| 0035 | Least-privilege access: replaces every earlier grant and policy | **Without it every query fails on a new project.** Staff work goes only through the server |
| 0036 | Cash orders placed and cancelled in one step; request limits | **Without it checkout refuses every order** |

### Why 0035 is needed

The older migrations relied on Supabase giving the app access to new tables automatically.
Supabase [stopped doing that for new projects](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically.md) from 30 May 2026.
On a local copy with the new behaviour, 0001–0034 installed without errors, but visitors, customers and the server were all refused.
The old automatic access was also far too broad, so 0035 clears it and lists everything allowed. Staff and admins get no more direct database access than a customer.

## What was checked

Two ways, both local (2027-01-01):

- **Empty Postgres 15 with stand-ins for Supabase's own tables** (`npm run test:db`): all 36 migrations, with Supabase's old and new access defaults, 176 checks.
- **Local Supabase** (real sign-in, data and storage services) holding test data: 0034–0036 applied on top, then a browser order and staff edits.

What they showed:

- 37 tables, all with row level security; 28 access policies; 19 triggers enabled; every constraint and index valid.
- Visitors read only published products and public settings. Draft products' prices and stock are hidden.
- Customers see only their own orders and details. They can't change an order, unblock themselves, become admin or run stock functions.
- Staff and admins have no extra direct access; the server checks their permission and writes the audit log, which can't be rewritten.
- `2_verify.sql`: every row `true` on the empty database. On the local Supabase only row 12 (no sample data) was `false`, as expected.

- **Installing from nothing:** on an empty local Supabase database (Postgres 15, with the real sign-in and storage tables), all 36 applied and all 14 rows were `true`.

- **Hosted `writespace` project (Postgres 17.11):** all 36 applied without errors and all 14 rows were `true`.

Not checked: the shop running against the hosted project. The first-admin script worked on it, and all 14 rows were still `true` afterwards.

Sixteen links between tables have no index. That's harmless at launch size; add indexes if Supabase's performance advisor flags them.

## Region

**In use: Sydney**, because Harsha chose to resume the existing project (2027-01-01). Singapore is faster from Sri Lanka: measured together that day, 55 ms against 140 ms for Sydney. Moving later means a new project and copying the data, which is easiest while the database is empty.

The earlier suggestion of US East only matched where the functions run now. It is the wrong choice for customers in Sri Lanka.

Median connection time from this Mac (UTC+5:30), eight tries each, one connection, 2027-01-01:

| Region | Time | Supabase | Vercel |
|---|---|---|---|
| **Singapore** | **48 ms** | `ap-southeast-1` | `sin1` |
| Mumbai | 100 ms | `ap-south-1` | `bom1` |
| Frankfurt | 142 ms | `eu-central-1` | `fra1` |
| N. Virginia | 280 ms | `us-east-1` | `iad1` (today) |

- Visitors from here already enter Vercel through Singapore, then cross to Virginia for every page.
- Each page makes several database calls, so functions and database must sit together. Moving only one of them makes pages slower.
- `vercel.json` sets the functions to `syd1`, next to the database. It takes effect on the live site when the branch is merged.
- Repeat the test on a Sri Lankan mobile connection before creating the project, as routes differ between providers.

## Vercel variables

Found by searching the source. Set them for **Production only**, so previews can't touch real orders. Mark secrets as Sensitive.

| Name | Secret | Needed |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | No | Before deploying |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Before deploying |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes, full database access** | Before deploying. Also signs checkout pages: after changing it, open checkout pages need a reload |
| `NEXT_PUBLIC_SITE_URL` | No | Before deploying (set to the vercel.app address; change it for a real domain) |
| `RESEND_API_KEY` | **Yes** | Before real orders |
| `ORDER_EMAIL_FROM` | No | Before real orders; must use a domain verified in Resend |
| `CONTACT_INBOX` | No | Before real orders, or set the support email in admin |
| `CRON_SECRET` | **Yes** | Only for cart reminder emails |
| `UNSUBSCRIBE_SECRET` | **Yes** | Same; falls back to `CRON_SECRET` |

Leave unset for a cash-only launch: `PAYMENT_PROVIDER`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`,
`PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_SANDBOX`, `PAYHERE_APP_ID`, `PAYHERE_APP_SECRET`,
`NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`, `NEXT_PUBLIC_PLAY_ENABLED`, `DEMO_CATALOG`, `ALLOW_DEMO_ADMIN`.

If any of the three Supabase values is missing in Production, the whole site shows a maintenance page (503), never sample data or an open admin.

Vercel sets `VERCEL_ENV` itself. `NEXT_PUBLIC_CURRENCY` is in `.env.example` but nothing reads it.
If Supabase is added through Vercel, check that these exact names were created.
