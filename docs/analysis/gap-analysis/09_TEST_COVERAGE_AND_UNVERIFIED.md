# 09 — Test Coverage and Unverified Behaviour

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

## Results on 24 December 2026

| Check | Result | What it proves |
|---|---|---|
| Unit tests | 416 of 416 passed, 44 files | Rules and calculations; database and gateways are replaced by stand-ins |
| Type check | Passed | Code fits together |
| Lint | Failed: 12 errors, 20 warnings | See the automatic-checks gap |
| Builds, demo and database mode | Passed | The app builds |
| Browser tests, demo mode | 40 passed, 1 failed, 1 skipped | Demo pages open and `/play` works. The failure is "add to cart", which needs a database. The skipped test is an empty card-payment placeholder |
| Database-mode page checks | 26 of 26 passed | Pages only, against a small stand-in server, **not real Supabase** |
| Package security check | Could not run | Nothing |
| Phone and tablet sweep of the live site | Failed to start | Nothing |

Most of the browser and page checks were made for WS-003. They do not show that ordering, accounts or admin work.

## What has been tested, by area

| Area | Unit | Browser | Real database |
|---|---|---|---|
| Prices, offers, delivery fees, cash rules | Yes | No | Audit, throwaway database |
| Cart | Parts | Fails in demo | Local, 28 Nov |
| Cash checkout | Parts | Local, 28 Nov | Local, 28 Nov; audit |
| Online payment | Parts, PayHere signature included | No | Audit, stand-in gateway |
| Refunds and cancelling | Parts | No | Audit, stand-in gateway |
| Blocking, staff roles, review rules | Yes | Parts, Nov | Local, 27–28 Nov |
| Book lists | Yes | Local, 27 Nov | Local, 27 Nov |
| Saving products, stock, offers, settings | Validation and some actions | No | No record found |
| Email | Text and rules only | No | Never sent |
| `/play` | Yes | Yes, incl. phone size | Not needed |
| Information pages | Yes | Yes | Not needed |

November results are recorded in [PROGRESS.md](../../../PROGRESS.md). Code has changed since and they were not repeated.

## Still unverified

- Real Supabase: access rules, sign-in, storage, stock under simultaneous orders.
- Real cart and checkout on the current code.
- PayHere and Stripe; Resend; Google sign-in.
- Any admin save in a browser, including the pack-price note.
- Signed-in customer pages.
- Sinhala and Tamil wording.
- Safari, Firefox, tablets, real phones, and admin on a phone.
- Reports with more than 1,000 rows.

## Checklist for the first real test database

1. Build it from the migrations, then from `setup.sql`; compare and save shop settings on both.
2. As a guest: cash delivery, pickup, over-limit order, blocked district, last item bought by two people at once.
3. As a customer: sign up, confirm, reset password, claim a guest order, address, wishlist, review with photo.
4. As staff with one permission: try every admin page by address.
5. As admin: edit a product during an order, adjust stock, change status, cancel, refund, offer, banner, CSV.
6. Send every email type to a real inbox.
7. Repeat guest checkout on a phone in Safari and Chrome.

## Testing gaps

| ID | Feature | Status | Priority | Related |
|---|---|---|---|---|
| [GAP-088](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-088) | Automatic checkout test | MISSING | P1 | T34, proposed WS-009 |
| [GAP-089](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-089) | Automatic checks on GitHub | PARTIAL | P1 | T34, AUD-14 |
| [GAP-090](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-090) | Database rule tests | MISSING | P2 | New |
| [GAP-091](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-091) | Project documents | PARTIAL | P3 | T35 |

## Details

### GAP-088

**Automatic checkout test** · MISSING · P1 · fix before: advertising

- **Problem:** No browser test places an order.
- **Evidence:** `tests/e2e/storefront.spec.ts:30` is an empty skipped test
- **Business impact:** A broken checkout can be released.
- **Solution:** Test a cash order on a test database.
- **Acceptance criteria:** The test fails when checkout is broken.
- **Dependencies:** GAP-053
- **Related IDs:** T34, proposed WS-009

### GAP-089

**Automatic checks on GitHub** · PARTIAL · P1 · fix before: advertising

- **Problem:** Lint cannot fail the run, and there are no browser tests.
- **Evidence:** Read: `.github/workflows/ci.yml`; 12 lint errors today
- **Business impact:** Faults can be merged.
- **Solution:** Clear the errors, make lint block, add browser tests.
- **Acceptance criteria:** A failing lint or browser test blocks merging.
- **Dependencies:** GAP-088
- **Related IDs:** T34, AUD-14

### GAP-090

**Database rule tests** · MISSING · P2 · fix before: advertising

- **Problem:** Access rules and stock functions have no saved tests; past checks were manual.
- **Evidence:** Read: no database tests in `tests/`
- **Business impact:** Rules can break unnoticed.
- **Solution:** Add repeatable tests.
- **Acceptance criteria:** Opening a private table makes a test fail.
- **Dependencies:** GAP-053
- **Related IDs:** New

### GAP-091

**Project documents** · PARTIAL · P3 · fix before: later

- **Problem:** Some disagree with the code, and WS-003's status is wrong on GitHub.
- **Evidence:** T35; GitHub `TASK_BACKLOG.md` still says PLANNED
- **Business impact:** Work gets repeated, as WS-003 was.
- **Solution:** Correct after review.
- **Acceptance criteria:** Status matches merged work.
- **Dependencies:** Owner approval
- **Related IDs:** T35
