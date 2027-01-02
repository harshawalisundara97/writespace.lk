# Launch blockers: cash on delivery only

Reviewed 2027-01-01. Database steps are in [PRODUCTION_DATABASE_SETUP.md](PRODUCTION_DATABASE_SETUP.md).

**Verdict:** the production database exists and passed its checks (2027-01-01). The site isn't connected to it yet. The admin lock and order protection are built and tested locally, not deployed. The shop is **not** ready for real orders: see sections 2 and 3.

## 1. Required before database creation

| | Item | Who |
|---|---|---|
| ☑ | The 36 migrations, including 0035 (access) and 0036 (orders). Without them a new project refuses every query and every order | Approved by Harsha 2027-01-01 |
| ☑ | Region: Sydney (`ap-southeast-2`), the existing `writespace` project. It can't be changed later | Chosen by Harsha 2027-01-01, in place of Singapore |
| ☑ | Start on Supabase Free, then Pro before any real customer data. Free pauses when idle and has no backups | Approved by Harsha 2027-01-01 |

## 2. Required before production deployment

| | Item | Who |
|---|---|---|
| ☐ | Move to Supabase Pro ($25 a month) before real customer data goes in | You |
| ☐ | Move off Vercel Hobby to Pro ($20 a month per deploying person). The team is on it, and [Vercel's terms](https://vercel.com/legal/terms) allow it only for personal or non-commercial use | You |
| ☐ | Review the WS-004 pull request now, but **merge it last**, after the other steps in this section. Merging to `main` deploys the live site, and until the Supabase variables are set it will show a maintenance page instead of today's preview | You |
| ☑ | Database applied and all 14 verification rows `true` | Done 2027-01-01 |
| ☑ | Sign-in settings: confirm email, password length, site address (step 5 of the guide) | Done 2027-01-01 |
| ☐ | Custom SMTP for sign-in emails (step 5 of the guide) | You |
| ☑ | The first admin (step 6 of the guide) | Done 2027-01-01. Admin sign-in not tested yet |
| ☐ | Set the four "before deploying" variables, for Production only | You |
| ☑ | **No demo mode in production.** With a Supabase variable missing, the site shows a maintenance page and the admin stays shut. The live address still has the old behaviour (open `/admin`, sample data only) until this is deployed | Done, not deployed |
| ☑ | Functions set to Sydney (`syd1`) in `vercel.json`, next to the database | Done, not deployed |
| ☑ | Password reset page | Done, approved 2027-01-01. Not deployed |
| ☐ | **Password reset email template** in the hosted project (step 5 of the guide). Without it, reset links don't work | You |
| ☑ | Adding staff requires a verified email | Done, not deployed |

## 3. Required before accepting real customer orders

| | Item | Who |
|---|---|---|
| ☑ | **Fake-order protection** (see below) | Done, not deployed |
| ☐ | Phone each first-time customer before packing. Made-up orders with a real-looking number can still get through | You |
| ☐ | Decide on a bot-check service (Vercel BotID). It can only be tested on a deployed preview | Both |
| ☑ | **Duplicate-order protection** (see below) | Done, not deployed |
| ☐ | A domain. `writespace.lk` doesn't currently resolve, and order emails are set to come from it | You |
| ☐ | Email: verify the domain in Resend, set the variables, and receive a real test order email and contact message | You |
| ☐ | Alert staff about new orders. Nothing does today; someone must watch the admin | Code |
| ☐ | Real products, photos, stock, fees, contact details and policies; then turn on cash on delivery | You |
| ☑ | Staff can no longer read or change data around the server (see Admin accounts) | Done, not deployed |
| ☐ | Full rehearsal on the live site: order, stock drop, pack, ship, deliver, cancel, restock | Both |
| ☐ | Restore a backup once, to prove it works | You |

Don't use promotions yet: shoppers can't load them from a real database, so codes and automatic discounts won't apply. Usage limits aren't recorded either.

## Findings

### Online payment and cash on delivery: fixed in this review

- Before: "Pay online" was the default even with no gateway, and the order failed after stock had been held.
- Now online payment needs `PAYMENT_PROVIDER` plus all of that provider's keys. On the live site, test keys don't count.
- Until then checkout shows cash on delivery only, and the server refuses anything else before touching stock.
- If cash on delivery is off, or the order is over its limit, the page says so and the button is disabled.
- Business quotes are separate: staff can turn an accepted quote into a bank-transfer order. It isn't offered at checkout.

### Messages that claimed success: fixed in this review

- **Contact form:** said "on its way" when email wasn't set up or was refused. It now fails clearly. Messages are still not stored anywhere but the email.
- **Order confirmation:** said "We've emailed the details" regardless. It now says so only if the email service accepted it; staff see "Email to customer not sent" on the order.
- **Order status in admin:** reported success even if saving failed. It now checks, warns if the shipping email fails, and stops two people cancelling the same order and restocking twice.
- **Quotes, stock alerts and cart reminders:** no longer count an unsent email as sent.

An order still succeeds if its email fails. "Accepted" means the email service took it, not that it reached the inbox.

### Fake orders, duplicates and limits: built

| Area | Now |
|---|---|
| Server checks | Prices, stock, delivery, district, fee and order limit are all recalculated on the server; draft products can't be added to a cart or ordered |
| Rate limits | Per visitor on checkout, contact, quotes, stock alerts, order tracking, sign-in, sign-up and password reset; most also per email or order number |
| Cash orders | At most 5 a day for one phone number and 5 for one email |
| Bot check | Checkout needs a signed page opened with that cart, and can't be sent within 1.5 seconds; hidden trap fields on checkout, contact and quotes |
| Phone | Must be a valid Sri Lankan number, saved in one form |
| Stock | Order and stock change together or not at all; stock can't go below zero |
| Double submission | One order per checkout page and per cart, enforced in the database |
| Order tracking | Guesses are limited; cash order numbers have 900,000 endings a day |

Still true: a cash order takes stock immediately and emails the address typed in, so someone patient can place a few fake orders within the limits.
That's why staff should phone first-time customers.

### Admin accounts

- No page or request lets someone make themselves admin. Every admin action checks permission on the server.
- The first admin is now created by a script that requires a verified email and runs only once.
- **Adding staff** needs an account with a verified email, so nobody can register a colleague's address first.
- Staff and admins have no extra direct database access: everything goes through the server, which checks permission and writes the audit log.
- Draft products, staff notes, roles and account locks are hidden from the public database API.
- No two-step sign-in. Use a long, unique password.

### Checks run

2027-01-01, all local: type check, 582 app tests, 176 database tests, lint on changed files (0 errors) and the production build pass.
On production builds: with no keys `/admin` and `/api/admin/*` return 503; with keys, signed-out visitors and customers are refused.
In a browser on local Supabase: a cash order, two tabs ordering at once (one order), a bad phone, a draft product, and cancelling twice (stock returned once). Password reset: 21 checks for customers and admins.
Not tested: the shop running against the hosted project, a deployed site, or real email delivery.
