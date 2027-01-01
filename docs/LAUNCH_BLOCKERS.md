# Launch blockers: cash on delivery only

Reviewed 2027-01-01. Database steps are in [PRODUCTION_DATABASE_SETUP.md](PRODUCTION_DATABASE_SETUP.md).

**Verdict:** the database design is ready to be created once you approve it. The shop is **not** ready for real orders.

## 1. Required before database creation

| | Item | Who |
|---|---|---|
| ☐ | Approve migration 0035. Without it, a new project refuses every query | You |
| ☐ | Approve Singapore (`ap-southeast-1`). It can't be changed later | You |
| ☐ | Approve Supabase Pro. Free pauses when idle and has no backups | You |

## 2. Required before production deployment

| | Item | Who |
|---|---|---|
| ☐ | Move off Vercel Hobby. The team is on it, and [Vercel's terms](https://vercel.com/legal/terms) allow it only for personal or non-commercial use | You |
| ☐ | Review and merge the WS-004 pull request, then the changes from this review | You |
| ☐ | Database applied and all 12 verification rows `true` | You, with the guide |
| ☐ | Set the four "before deploying" variables, for Production only | You |
| ☐ | **Refuse to run in demo mode in production.** If the Supabase variables are missing, the site silently shows sample products and **opens `/admin` to everyone**. The live address does this today, with sample data only | Code |
| ☐ | Add `"regions": ["sin1"]` to `vercel.json` with the database | Code |
| ☐ | **Password reset page.** The reset email leads to the sign-in page, where there is nowhere to enter a new password. An admin who forgets theirs is locked out | Code |
| ☐ | Use email verification as a condition for adding staff (see Admin accounts) | Code |

## 3. Required before accepting real customer orders

| | Item | Who |
|---|---|---|
| ☐ | **Fake-order protection.** There is none today (see below) | Code + you |
| ☐ | **Duplicate-order protection** (see below) | Code |
| ☐ | A domain. `writespace.lk` doesn't currently resolve, and order emails are set to come from it | You |
| ☐ | Email: verify the domain in Resend, set the variables, and receive a real test order email and contact message | You |
| ☐ | Alert staff about new orders. Nothing does today; someone must watch the admin | Code |
| ☐ | Real products, photos, stock, fees, contact details and policies; then turn on cash on delivery | You |
| ☐ | Limit what staff can see and change directly (see Admin accounts). Not urgent while you are the only admin | Code |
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

### Fake orders, duplicates and limits: investigated, not built

| Area | Today |
|---|---|
| Server checks | Good: prices, stock, delivery, district, fee and order limit are all recalculated on the server |
| Rate limits | None on checkout, contact, quotes, stock alerts or order tracking |
| Bot check | Hidden trap field on contact and quotes only; none on checkout |
| Phone | Any 7–20 characters, so "aaaaaaa" passes. This is the number the courier needs |
| Stock | A cash order takes stock immediately, so fake orders can empty the shop |
| Email abuse | Each order emails any address typed in |
| Double submission | The button disables, but the server makes a new order key on every attempt. Two simultaneous requests can make two orders |
| Order tracking | Order numbers have only 9,000 endings a day and guesses aren't limited, though the matching email or phone is also needed |

**Recommended before launch:** Sri Lankan phone validation; one order key per checkout attempt, enforced by the database's existing unique rule;
limits per visitor and per phone; a bot check on checkout; and staff phoning to confirm each first-time order before packing.

### Admin accounts

- No page or request lets someone make themselves admin. Every admin action checks permission on the server.
- The first admin is now created by a script that requires a verified email and runs only once.
- **Adding staff** matches on email without checking it is verified. Someone could register a colleague's address first.
- **Any** staff member can read all orders and customer details through the database API, whatever permissions they have.
- Staff with order permission can change an order's total that way too, with no audit record.
- Prices of **draft** products are readable by anyone who queries the database API. Don't store secret launch prices there.
- No two-step sign-in. Use a long, unique password.

### Checks run

Type check, 484 unit tests, lint on changed files (0 errors) and the production build pass, as do the local database access checks.
Not tested: real Supabase, real email delivery, or a browser order on a live database.
