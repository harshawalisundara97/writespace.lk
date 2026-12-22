# 10 — Final Implementation Decision

Date: 22 December 2026 · Code checked: `main` @ `6d8d5e7` · Status: **proposal. The owner chose to open with cash on delivery first (22 December 2026). No task has been approved to start**

This is the second-stage check of reports 01–09. Where it disagrees with them, **this document wins**. No application code was changed and nothing was started. Four tasks were later added to the backlog at the owner's request (section 11).

---

## 1. Decision in short

**Do not take real orders yet.** The shop will open with **cash on delivery only**, and add PayHere later.

- **Before opening with cash:** 5 blockers (B01, B07, B08, B10, B12), plus B11 if more than 24 products are listed together.
- **Before switching on online payment:** 6 more (B02 to B06, and B09).

| Group | Count | When |
|---|---|---|
| Blockers for a cash opening | 5, plus 1 conditional | Before the first real order |
| Blockers for online payment | 6 | Before "Pay online" is shown |
| Critical bug fixes | 12 | Before advertising the shop, or before turning on the feature concerned |
| Essential improvements | 13 | After opening, in order of value |
| New features worth building | 4 | After the essentials they depend on |
| Optional later | 11 | Only with proof of demand |
| Rejected for now | 7, plus the ideas report 05 already set aside | Not planned |

**What the check found**

- All **36 defects are real**. Five were described slightly wrongly and are now corrected. Several matter less than first stated, and some matter more.
- **17 new problems** turned up (N01–N17, Appendix C). The worst: a partial refund puts the *whole* order back in stock by default.
- Of the **34 missing features**, 26 are fully absent. Eight already have a working part or some page text, so they must be extended, not rebuilt.
- Of the 19 tasks in Stages A to C, **9 already exist** in the project's plans. They are reused here, not duplicated.

---

## 2. How this was checked

| Method | Used for |
|---|---|
| Built a throw-away local database from the project's 33 migrations and sample data | Access rules, stock functions, hold clean-up, set-up file |
| Ran the project's real order, refund, checkout, promotion, points and list-matching code against it | Payment, pricing, stock, refund and order findings |
| Read the source code | Everything else |

**Not checked:** a real PayHere or Stripe payment, real emails, a real Supabase project, the app build, the test suite, or checkout in a browser. The gateway, email and sign-in were replaced by stand-ins in the runs above. TASK-NEXT-001d is still needed to prove real payments.

---

## 3. Verified production blockers

A blocker is something that charges a customer wrongly, loses an order or stock, misleads buyers, or stops the shop from running. All are met in normal use, except B12, which takes only one careless or hostile visitor.

**Cash opening:** B01, B07, B08, B10, B12, and B11 if it applies. **Online payment:** B02, B03, B04, B05, B06, B09.

| ID | Blocker | What happens today | Findings | Closed by |
|---|---|---|---|---|
| B01 | Pack price is not charged | Tested: a pack shown at Rs 1,200 is charged at Rs 1,500 | T04 | WS-003 shows the item total; WS-011 later charges the real pack price |
| B02 | Declined and late payments | Tested: after a decline the order is cancelled. If the customer then pays, the money is taken, the order stays cancelled, and nobody is told. The confirmation page says "Payment processing…" for good | T05, N04, N07, N09 | WS-012, AUD-05 |
| B03 | Unpaid stock is never released | Tested: a customer who goes back and retries can be blocked by their own earlier hold, even a day later | T07, N03 | AUD-05, AUD-06 |
| B04 | Refunds can exceed the payment and corrupt stock | Tested: two 60% refunds are both accepted by our code. A small partial refund returns every item to stock. A failed gateway refund is still recorded as refunded | T13, N01, N08 | AUD-06 |
| B05 | Cancel and "Mark paid" leave money and stock wrong | Tested: cancelling a paid order gives no refund, no stock and no email. "Mark paid" on an unpaid online order leaves its stock held for good | T14, N02, N03 | AUD-06 |
| B06 | Payment messages can be lost | One failure while saving a payment message means it is never processed. The order stays unpaid although the customer paid | T18, N05 | AUD-05 |
| B07 | Saving a product overwrites stock | The stock number from when the page was opened replaces the current one, so sales made meanwhile vanish. SEO text is wiped too | T11 | WS-004 |
| B08 | Launch set-up is unsafe | If the site address is missing, PayHere is told to report to `localhost`. A database built from the set-up file cannot save shop settings and contains sample products and offers | T10, N11, N14 | WS-005 |
| B09 | Online payment is unproven | PayHere has never been run end to end. Stripe, the default, does not list Sri Lanka | R09 | TASK-NEXT-001d |
| B10 | The shop makes untrue claims | Random photos stand in for products; customer numbers and reviews are invented; two return periods; a "10% off" offer whose code is never sent | T12, N16 | WS-003 |
| B11 | *Conditional:* the catalogue cannot be browsed past 24 items | There is no link to page 2, and filters only see the current page. The 21 photographed products fit on one page, so this blocks launch **only above 24 products in one list** | T03 | WS-013 |
| B12 | Fake cash orders can empty the shop | Tested: one visitor placed 10 cash orders with the phone number `0000000`. All were accepted, and 100 units went to 0. Cash orders take stock at once, with no limit and no check | N17 | WS-006 |

**Main code locations**

- B02: `src/lib/payments/order-payment.ts:27`, `src/lib/payments/order-payment.ts:32`, `src/lib/payments/order-payment.ts:61`
- B04, B05: `src/lib/admin/order-actions.ts`, `src/components/admin/order-controls.tsx`
- B06: `src/app/api/webhooks/stripe/route.ts:26`, `src/app/api/webhooks/payhere/route.ts:31`
- B07: `src/lib/admin/product-actions.ts:50`, `src/components/admin/product-form.tsx:98`

### Launch set-up that is not code

These also block real orders. They belong to the owner, with WS-005 as the checklist.

1. Production Supabase, Resend and the real site address.
2. **Real products, prices and photos in the live database.** No existing task covers this: RCAT-02 only fills the demo site.
3. A hosting plan that allows business use. `ARCHITECTURE.md:16` rules out Vercel's free plan; the plan in use is unknown.
4. A reviewed privacy notice. Parts of the data protection law apply from [1 January 2027](https://www.dpa.gov.lk/Gazet/2498-16_E.pdf).
5. Sinhala and Tamil text reviewed (TASK-NEXT-010d) **or** the language switch hidden. The project's own rule is "native review before launch".

### Opening with cash on delivery only

**What was run and works:** stock is taken once, a single cancel returns it, and the Rs 25,000 cap and district rules hold.

**What a cash-only shop still needs**

| Need | Why | Task |
|---|---|---|
| A real cash-only setting | "Pay online" is always shown and is the default (N15). Hiding the button is not enough: in our test (with a stand-in gateway) the server still accepted an online order, so it must refuse it too | WS-005 |
| A way forward for orders cash cannot cover | Above Rs 25,000, or in a district without cash on delivery, the shopper would have no way to pay. Send them to the quote page, which already ends in a bank-transfer order | WS-005 |
| Protection from fake orders | See B12 | WS-006 |
| Correct payment wording | The FAQ says "We accept major credit and debit cards" | WS-003 |

**Known limits until Stage B**

- Cash refunds cannot be recorded (N06). Staff write an order note.
- If two staff cancel the same order at the same moment, stock is returned twice. One person should handle cancellations.
- Cancelling a refused parcel puts its stock on sale at once. **Cancel only when the parcel is back.**

---

## 4. Critical bug fixes

Real defects that do not stop the first order, because the feature is off, rare, or can be avoided for a short time.

| Finding | Problem | Safe until fixed if… | Closed by |
|---|---|---|---|
| T01, N10 | Offers never load for shoppers; a free-delivery offer can also be lost behind another offer | No offer is advertised | WS-010 |
| T02 | Offer limits are not enforced | No limited code is issued | AUD-07 |
| T08, T15 | Password reset is a dead end; sign-in can forward to an outside site | Customers can still buy as guests | AUD-09 |
| T17 | Withdrawn items already in a cart can be bought | Staff set stock to 0 before withdrawing an item | AUD-08 |
| T28 | Two checkouts can spend the same points | Loyalty stays off (the default) | AUD-08 |
| T27, N13 | A blank CSV cell sets price or stock to 0, or unpublishes the product. A blank price in the form also becomes Rs 0 | CSV import is not used, and prices are checked by eye | WS-004 |
| T16, T36 | No limit on repeated requests; anyone can trigger many emails | Traffic is small and watched | AUD-10 |
| N06 | Refunds for cash and invoice orders cannot be recorded | Staff write an order note | WS-007 |
| T23, T29 | No error alerts; no tested restore | Staff compare PayHere with orders daily; backups are on | WS-008 |
| T20, T21, T19, T30 | Missing security headers and upload checks; admin opens with sample data if keys are missing | Keys are confirmed at launch | AUD-12 |
| T34 | No automated check of checkout before release | Manual test before each release | WS-009 |
| F05 | Newsletter saves nothing | The form is hidden by WS-003 | AUD-13 |

**Take care with T01:** the sample offers from the set-up file are active. Fixing T01 on such a database would switch on a real 15% discount. WS-005 must come first.

Sections 3 and 4 cover recommendations R01, R02, R04–R12, R14 and R21, plus the alert and backup half of R13.

---

## 5. Essential ecommerce improvements

| Order | Recommendation | Decision | Task |
|---|---|---|---|
| 1 | R03 Paging and filters | **Do.** Keep the working `?page=` value and add links; move filtering into the database | WS-013 |
| 2 | R24 Lists in Sinhala, Tamil and Singlish | **Do.** Tested: pure Sinhala or Tamil lines disappear with no message (T09). Use the existing synonym table | WS-014 |
| 3 | R15 Collections and R16 Back-to-school page | **Do together.** Tables and access rules exist; only the admin screen and page are missing (T06) | WS-015 |
| 4 | R17 Phone fixes, R18 Menu, R27 Cart and search box | **Do, smaller.** Add links and fix layout. Skip a deep menu while there are about 21 products | WS-016 |
| 5 | R19 Address and phone | **Do, smaller.** Use the existing 25-district list for every delivery order. No province field. Also save the variant name on orders (T33) | WS-017 |
| 6 | R32 Admin at scale | **Merge into AUD-11.** Add product search, because products beyond the newest 200 cannot be found (N12), and a low-stock email | AUD-11 |
| 7 | R29 Images | **Merge into AUD-14.** Page caching (T24) is separate and optional, see section 7 | AUD-14 |
| 8 | R20 Delivery price and date | **Do, smaller.** District rates only. Products have no weight field, so leave weight out. Needs courier rate cards | WS-018 |
| 9 | R26 Variant choice | **Do** once real size, ruling and page data exists | WS-019 |
| 10 | R30 Accessibility | **Do** | WS-020 |
| 11 | R13 Sales measurement | **Do** the analytics half here | WS-021 |
| 12 | R31 Rich search results | **Do.** Today every product is described to Google as in stock | WS-022 |
| 13 | R23 Sinhala and Tamil through checkout | **Do after** TASK-NEXT-010d | WS-023 |

R21 (cash-on-delivery confirmation) moved to Stage A, because the shop opens with cash only. It stays small: a "Confirmed" mark and a call or WhatsApp button, with no automatic messages.

---

## 6. Recommended new features

| Recommendation | Why it earns its place | Build on | Task |
|---|---|---|---|
| R25 School list hub | The clearest local advantage. Atlas sells grade lists only | Saved lists, picker, matching and alternatives already work; add pages per school and grade, and sharing | WS-024 |
| R22 WhatsApp updates | Local norm for contact | Start with a staff button that opens WhatsApp with the text ready. No paid service | WS-025 |
| R33 Refills and matching items | Low effort, repeat orders | Same pattern as "bought together" | WS-026 |
| R41 Name labels | Useful for every school child | Sell as a normal product with a text field. Find a printer first | WS-027 |

---

## 7. Optional future enhancements

No task IDs are proposed. Review these after one school term of real sales.

| Recommendation | Wait for |
|---|---|
| R28 Cancel and return requests | **Owner decision.** `docs/CUSTOMER_ENHANCEMENTS_PLAN.md` deferred this on purpose. Showing the full order breakdown and courier link is harmless and can join WS-017 |
| R29 Page caching (T24) | Real traffic figures. Risk of showing one customer's data to another |
| R34 Gift service | Gift wrap already works at checkout. A gift page can be a normal collection |
| R37 Buying guides | Start with two or three pages, not ten in three languages |
| R39 Courier booking | Enough parcels per day. On 16 November the owner chose manual tracking links |
| R40 Phone sign-in | Already CUST-06. Each code costs an SMS |
| R42 Build-your-own kit | Pack pricing (WS-011) proving popular |
| R43 My School Bucket | The list hub being used, and legal advice on children's data |
| R46 Business accounts | Repeat quote customers. Quotes, tier prices and invoice orders already work |
| R48 Replenishment reminders | A year of orders |
| R50 Referral credit | Already CUST-09. Needs loyalty switched on and T28 fixed |

---

## 8. Rejected or unnecessary

| Recommendation | Reason |
|---|---|
| R35 E-gift cards | Stored money needs a balance ledger, fraud controls and accounting advice. No local demand was shown |
| R36 Product finder quiz | Made for large pen and notebook ranges. Good filters do the job here |
| R38 Buy now, pay later | Only 3% of shoppers preferred it in the report cited in 05, and school baskets are small |
| R44 School and teacher portal | No partner schools yet. Staff can enter lists today |
| R45 List photo upload | The owner chose paste-only on 16 November. Reading Sinhala and Tamil handwriting is unreliable, and photos may show children's names |
| R47 Allowance vouchers (software) | Nothing to build until the Ministry answers. **Keep the phone call** |
| R49 Demand forecasting | There is no sales history to learn from |

The list in [05](05_RECOMMENDED_FEATURES.md) under "Considered and not recommended now" stands. That includes product video, Q&A, comparison, live chat, loyalty tiers and international delivery.

**Smaller parts also dropped:** province field (R19), weight pricing (R20), automatic refusal limits (R21), and a pack stored as a special cart group (R02, see section 9).

---

## 9. Recommendations that carry risk

| Item | Risk | Type | Rule to follow |
|---|---|---|---|
| R01 | Opening `promotions` to public reading would expose every code. Even now, `/promotions` prints the code of any offer it can read | Security | Load offers on the server only. Decide which codes may be shown |
| R05 | Cancelling expired orders without the late-payment alert would create **more** paid-but-cancelled orders. Tested: nothing is recorded today | Data | Ship both parts of AUD-05 together |
| R04 | An order kept open after a decline must still end | Data | Do AUD-05 first; the hold expiry then closes it |
| R02 | A "pack group" changes the cart that `/play`, lists and reorder also use | Architecture | Give the saving as a server-worked discount when the full pack is in the cart. No change to cart tables |
| R07 | Editing stock directly bypasses the stock history | Data | Change stock only by a recorded adjustment, never below what is held |
| R12 | A shared limit can block real users behind one mobile network. Sign-in requests all come from our server's address | Security | Combine address with email or order number; keep limits generous |
| R13 | Error logs and analytics can leak names, phones and addresses | Privacy | Strip personal data; no tracking before consent |
| R14 | Self-service deletion could remove orders needed for accounts | Data | Handle requests by hand at first |
| R20 | Wrong district rates change every order total | Money | Server decides the price; test the old flat rate as the fallback |
| R25, R43 | Lists tied to schools and children | Privacy | Never store a child's name in the hub |
| R29 | Pages read cookies for language and session | Security, performance | Do not cache shared pages until that is separated |
| R39 | Courier keys and customer addresses leave our system | Security | Server-side only, and named in the privacy notice |
| R03, R32 | Searching a large table on every view | Performance | Add indexes and test with 1,000 products |

**Conflicts with the project's own rules**

| Rule or decision | Affects |
|---|---|
| Customer self-service cancel and returns were deferred | R28 |
| Book list is paste-only | R45 |
| Courier links are entered by hand | R39 |
| Demo mode must keep working | Every change to catalogue, cart or checkout. Note: the demo filters correctly, so it **hides** T03 |
| Payments stay behind one interface | WS-012, AUD-06 |
| Schema stays the same in the migrations, `supabase/setup.sql` and `supabase/seed.sql` | Already broken: six delivery settings are missing from the set-up file (N11) |

---

## 10. Dependencies

```mermaid
flowchart LR
  W3[WS-003 truthful<br/>shop] --> C((Open:<br/>cash only))
  W4[WS-004 safe<br/>stock saving] --> C
  W5[WS-005 set-up and<br/>cash-only setting] --> C
  W6[WS-006 order<br/>confirmation] --> C
  C --> A06[AUD-06 refunds<br/>and cancel]
  A06 --> W7[WS-007 cash<br/>refunds]
  A06 --> P[NEXT-001d<br/>PayHere proof]
  A05[AUD-05 holds and<br/>payment messages] --> W12[WS-012 declined and<br/>late payments]
  W12 --> P
  P --> L((Online<br/>payment on))
  C --> W10[WS-010 offers] --> A07[AUD-07 limits]
  W10 --> W11[WS-011 pack price]
  W11 --> H[WS-024 school<br/>list hub]
  W13[WS-013 paging] --> H
  W14[WS-014 list<br/>languages] --> H
```

| Task | Must come after | Why |
|---|---|---|
| WS-006 | WS-005 | Both change checkout and the order tables |
| WS-012 | AUD-05 | Open orders need the expiry job to end them |
| NEXT-001d | WS-012, AUD-06, WS-005, merchant account | It tests decline, cancel and refund at the real address |
| WS-010 | WS-005 | Sample offers must be gone first |
| AUD-07 | WS-010 | Limits cannot be tested while offers do not load |
| WS-011 | WS-010 | Uses the same discount step; must decide how pack and offer combine |
| WS-007 | AUD-06 | Same refund rules |
| Opening | WS-003, WS-004, WS-005, WS-006, set-up list | These close every cash blocker |
| WS-018 | WS-017, courier rates | Needs a district on every order |
| WS-023 | NEXT-010d | Wording must be approved first |
| WS-024 | WS-011, WS-013, WS-014, real catalogue | Lists need correct prices, findable products and all three languages |

**Correction to report 08:** pack pricing does not have to wait for refunds. Refunds are entered as amounts for the whole order, so an order-level saving works with them.

**Scheduling note for AUD-05:** Vercel's older cron jobs run only once a day on the free plan ([limits](https://vercel.com/docs/cron-jobs/usage-and-pricing)). Holds last 15 minutes, so that is too slow. Use a paid plan, or let the database run the clean-up itself with [Supabase Cron](https://supabase.com/docs/guides/cron/quickstart).

---

## 11. Proposed implementation sequence

- Existing IDs are **reused**. New IDs follow `TASK_BACKLOG.md`: next free number, never reused.
- **WS-003 to WS-006 were added to the backlog on 22 December 2026** at the owner's request, as planned work. Their full plans are in `TASK_BACKLOG.md`, which wins if the two differ.
- **WS-007 to WS-027 are proposals only.** Their numbers may change, because the backlog gives out the next free number when a task is added.
- One task at a time, each started only on Harsha's approval. Sizes use the project's scale: S, M, L.

### Stage A — Before opening with cash on delivery

| Step | Task | Scope | Size |
|---|---|---|---|
| 1 | **WS-003** Truthful shop | Neutral "photo coming soon" tile; remove all four home page figures and the three named reviews, with nothing invented in their place; 14-day return period everywhere; correct delivery, refund and **payment** text; label the preview site and remove its sample reviews and contact details; hide the newsletter; packs show the item total | S |
| 2 | **WS-004** Safe product saving | T11, T27, N13 | M |
| 3 | **WS-005** Launch set-up and cash-only setting | T10, N11, N14, N15; server refuses online orders while the setting is off; quote link for orders cash cannot cover; a setting to hide the language switch; checklist from section 3 | M |
| 4 | **WS-006** Order confirmation and fake-order protection | N17, R21: +94 phone check; "Confirmed" mark needed before packing; a limit on unconfirmed orders per phone and email | M |

Then complete the set-up list in section 3 and open.
If the live catalogue will show more than 24 products in one list, add **WS-013** here.

### Stage B — After opening, before advertising

| Step | Task | Scope | Size |
|---|---|---|---|
| 5 | **AUD-06** Refunds and cancel | As planned, **plus** N01, N02, N03, N08 and a cancellation email | M |
| 6 | **WS-007** Cash and invoice refunds | N06. Aim to finish before the first return | S |
| 7 | **AUD-10** Request limits | T16, T36, **plus checkout**, which the current plan leaves out | M |
| 8 | **AUD-09** Password reset | T08, T15 | S |
| 9 | **WS-008** Alerts and restore drill | T23 (errors only), T29 | S |
| 10 | **WS-009** Checkout test in CI | Cash orders first; online cases are added in Stage C (T34) | M |
| 11 | **AUD-08** Cart and points | T17, T28 | S |
| 12 | **WS-010** Offers load correctly | T01, N10 | S |
| 13 | **AUD-07** Offer limits | T02 | M |
| 14 | **WS-011** Pack price charged | T04 | M |
| 15 | **AUD-12** Hardening | T19, T20, T21, T30 | M |
| 16 | **AUD-13** Newsletter | F05, after the owner's decision | S |

### Stage C — Before switching on online payment

Start this when the PayHere merchant account is ready. It can move ahead of Stage B steps 7 to 16, but not ahead of AUD-06.

| Step | Task | Scope | Size |
|---|---|---|---|
| 17 | **AUD-05** Holds and payment messages | As planned, **plus** N05 for both gateways and a schedule that runs every few minutes | M |
| 18 | **WS-012** Declined and late payments | T05, N04, N07, N09 | M |
| 19 | **TASK-NEXT-001d** PayHere proof | Pay, decline, cancel, late payment, refund. Then turn the setting on | M |

### Stage D — Essential improvements

| Step | Task | Size |
|---|---|---|
| 20 | **WS-013** Paging and filters | M |
| 21 | **WS-014** Lists in three languages | M |
| 22 | **WS-015** Collections and back-to-school page | M |
| 23 | **WS-016** Phone fixes, menu, cart and search box | M |
| 24 | **WS-017** District and variant name on orders | M |
| 25 | **AUD-11** Admin at scale: T22, T31, T32, N12 | M |
| 26 | **AUD-14** Clean-up and images (T25) | M |
| 27 | **WS-018** Delivery price and date by district | M |
| 28 | **WS-019** Variant choice | M |
| 29 | **WS-020** Accessibility (T26) | M |
| 30 | **WS-021** Sales measurement | S |
| 31 | **WS-022** Rich search results | S |
| 32 | **TASK-NEXT-010d**, then **WS-023** Local languages through checkout | L |

### Stage E — New features

| Step | Task | Size |
|---|---|---|
| 33 | **WS-024** School list hub | M |
| 34 | **WS-025** WhatsApp message button | S |
| 35 | **WS-026** Refills and matching items | S |
| 36 | **WS-027** Name labels | M |

**Season:** Term 1 starts on 4 January 2027. Do not rush the opening to meet it. Term 2 starts on **26 April 2027** and is the better target for the list hub.
**WS-002** (calculators) keeps its place in the backlog and still waits for client data.
**T35** needs no task: correct each document with the related change. The WS-001 status was corrected when Harsha closed it on 23 December 2026.

---

## 12. Tests and acceptance criteria

These add to the project's normal "Definition of done": typecheck, unit tests, build, clean lint, matching schema files, access rules checked, phone view at 375 px, admin changes logged, demo mode working.

### Stage A

| Task | Test | Accept when |
|---|---|---|
| WS-003 | Open home, product, pack, returns, delivery and FAQ pages in demo and database mode | No random photo, unproven figure, named home page review or unsupported offer remains, and nothing invented replaces them. The 14-day return period and the delivery times are the same everywhere. No page promises card payment. The pack price shown equals the cart total |
| WS-004 | Edit a product while an order is placed; save without touching SEO; import blank, "1,200", negative and text cells | Stock reflects both changes and has a history entry. SEO text is kept. Blank cells mean "no change". Bad rows are listed and not saved. A price of 0 needs confirmation |
| WS-005 | Build one database from migrations and one from the set-up file and compare; start production without a site address; with the cash-only setting on, send an online order straight to the server; try Rs 26,000 and a district without cash on delivery | Both schemas match. Shop settings save on both. A production database holds no sample products or offers. A missing address stops the start with a clear message. The online order is refused and holds no stock. The shopper is shown the quote page |
| WS-006 | Order with phone `0000000`; place several orders with one phone or email; pack an unconfirmed order; cancel one | A phone that is not a valid +94 number is refused. Orders over the limit are refused politely and take no stock. Packing needs confirmation first. Cancelling returns stock once. Staff see unconfirmed orders at the top |

### Stage B

| Task | Test | Accept when |
|---|---|---|
| AUD-06 | Two 60% refunds; two 50% refunds; two refunds at once; gateway says "failed"; partial refund with one item returned; cancel paid and unpaid orders; cancel twice at once | Total refunds never exceed the payment. Two halves become "refunded". A failed refund changes nothing. Only chosen items return to stock. Paid orders need a refund before cancelling. Holds are released once. "Mark paid" is not offered for unpaid online orders |
| WS-007 | Record a cash refund on a delivered order | Amount, method, staff name and stock choice are saved. No gateway call is made. Reports subtract it |
| AUD-10 | Send one request over the limit on each public form | A friendly refusal. Normal use, including several people on one network, is unaffected |
| AUD-09 | Reset by email; reuse the link; sign in with an outside address in the link | The new password works, an old link is refused, and the user stays on our site |
| WS-008 | Trigger a test error; restore a backup into an empty project | An alert arrives without personal data. The restored shop shows the same order count |
| WS-009 | Break checkout on a test branch | CI fails and blocks the change. It covers a cash order and a cancel now, and decline and refund after Stage C |
| AUD-08 | Withdraw an item that is in a cart; spend the same points twice at once | The item is removed with a message. Only one checkout gets the points |
| WS-010 | Read offers as a visitor through the public API; use a code smaller than the automatic offer; list an ineligible offer first | No codes are readable. The cart explains which offer won. Free delivery is not lost |
| AUD-07 | Use a one-time code twice, as customer and guest; cancel the first order | The second use is refused. Cancelling frees the use |
| WS-011 | Full pack, pack with one item removed, two packs, pack plus code, pack bought through `/play` | The advertised price is charged. The saving ends when the pack is incomplete. The combining rule is applied and shown |
| AUD-12 | Check response headers; upload an SVG; open an invoice without permission; remove the database keys | Headers present, upload refused, access refused, admin closed |
| AUD-13 | Subscribe and unsubscribe | Consent is stored with date and source, or the form is gone |

### Stage C

| Task | Test | Accept when |
|---|---|---|
| AUD-05 | Expire a hold; send the same payment message twice; make the first attempt fail; send a wrong amount; place a cash order and run the clean-up | Expired hold released and order cancelled. A failed message is processed on retry. A repeat changes nothing. A wrong amount is refused and staff are told. Cash orders are untouched |
| WS-012 | Decline then pay; decline then leave; pay after expiry; two successful PayHere payments; stock too low at payment | One paid order, one email, stock taken once. A late or second payment is flagged with its gateway number and staff are emailed. A stock failure is flagged, never silent. The confirmation page shows paid, failed, cancelled or waiting correctly |
| NEXT-001d | PayHere sandbox: pay, decline, retry, cancel, late payment, full and partial refund | Each result matches the order, stock and email. Note whether PayHere offers a retry after a decline. Record evidence in the plan document |

### Stages D and E

| Task | Accept when |
|---|---|
| WS-013 | With 1,000 products, every product can be reached, filters and counts match the database, and links can be shared. Demo and database mode agree |
| WS-014 | A list of 20 mixed Sinhala, Tamil and Singlish lines shows **all 20 lines**. Quantities "(2)", "- 4" and a final "3" are read. Unmatched lines are shown, never dropped |
| WS-015 | Staff add, order and remove products in a collection, and the change appears on the shop and in the activity log |
| WS-016 | At 375 px the buy button stays visible, prices do not overflow, and School Lists, Track order and Quotes are in the menu |
| WS-017 | Every delivery order has a valid district, whatever the payment method. Orders and emails name the exact variant. Old addresses still load |
| AUD-11 | Totals are right with more than 1,000 orders. Any product can be found. The category chart shows data. Commas in search work |
| AUD-14 | Lint passes. Product images have alt text and load lazily |
| WS-018 | The price shown before checkout equals the price charged for all 25 districts. Dates skip weekends and holidays |
| WS-019 | Size, ruling and pages are chosen separately, and impossible choices are disabled |
| WS-020 | Search, cart, quick view, filters and checkout can be used by keyboard alone |
| WS-021 | View, add, checkout and purchase counts match a test run, with no personal data sent |
| WS-022 | Google's rich results test passes, and sold-out items are marked sold out |
| WS-023 | A native speaker completes an order in each language and approves the wording |
| WS-024 | A parent opens a school link on a phone, adjusts the list and adds it to the cart at the shown total. Draft lists stay private |
| WS-025 | The button opens WhatsApp with the correct text and number, and is hidden without consent |
| WS-026 | Linked refills appear on the product page. Sold-out ones are marked |
| WS-027 | The label text is shown on the order and packing slip exactly as typed, with a length limit |

---

## 13. Do not rebuild: these already work

"Run" means the code was executed for this check. "Read" means it was reviewed only.

| Feature | Checked | Note |
|---|---|---|
| Totals worked out on the server | Run | Prices sent by the browser are ignored |
| Stock holds under load | Run | 20 buyers at once for 5 units: 5 succeeded, 15 refused |
| Normal online order | Run | Paid once, stock taken once, repeated message ignored |
| Cash-on-delivery order, fee, cap and districts | Run | Safe from the planned hold clean-up |
| Order status rules | Run | Delivered cannot go back to paid |
| One full refund with restock | Run | Works; only partial and repeated refunds are wrong |
| Hold clean-up function | Run | Correct; it only needs a schedule |
| Quote to invoice order | Run | Two conversions at once create one order |
| Private data access | Run | A visitor sees no orders, payments or customers and cannot call stock functions |
| Quantity discounts and offer engine | Run | Limits and percentages are right when offers are loaded; one ordering bug (N10) |
| English list matching with alternatives | Run | Extend it, do not replace it |
| Saved school lists and school/grade picker | Read | Base for WS-024 |
| Search with synonyms and spelling tolerance | Read | Reuse for WS-014 |
| Wishlist, recently viewed, bought together | Read | "Save for later" is not needed |
| Reviews with photos, moderation and verified buyers | Read | – |
| Back-in-stock alerts, cart reminder, preferences | Read | – |
| Loyalty points | Run in part | Works apart from T28; off by default |
| Gift wrap and message | Read | Base for R34 |
| Guest checkout, tracking, guest-to-account | Read | – |
| Staff roles, activity log, invoices, packing slips | Read | – |
| Payment interface and PayHere signature check | Read | Extend; do not add a second path |
| `safeNextPath` redirect check | Read | Reuse in AUD-09 |
| `?page=` value and total count | Read | Reuse in WS-013 |
| `/play` | Read | Uses the same cart, so test it after cart changes |

---

## 14. Decisions needed from the owner

| # | Question | Our advice |
|---|---|---|
| 1 | Open with cash on delivery only, or wait for PayHere? | **Decided 22 December 2026: cash on delivery first** |
| 2 | Returns within 7 or 14 days? | **Decided 22 December 2026: 14 days** |
| 3 | Can the home page figures and reviews be proven? | **Decided 22 December 2026: no evidence, so remove them all** (see below) |
| 4 | Newsletter: hide, or store sign-ups? | Hide now, decide in AUD-13 |
| 5 | Which hosting plan? | One that allows business use and frequent scheduled jobs |
| 6 | Who reviews the Sinhala and Tamil text? | If nobody yet, hide the switch at launch |
| 7 | Can customers cancel or request returns themselves? | Keep it deferred |
| 8 | Which courier, and at what rates per district? | Needed for WS-018 only |
| 9 | Who reviews the privacy notice? | A local adviser, before real customer data is stored |
| 10 | Keep the Rs 150 cash fee? In a cash-only shop nobody can avoid it, and it is also added when customers **pay at the store** | Set it to 0 and include the cost in the delivery charge. Both are existing settings |
| 11 | How are cash customers refunded, and how soon? | **Decided 22 December 2026: bank transfer within 5–7 working days** |
| 12 | Are the times and promises on the delivery page correct? | **Decided 22 December 2026: yes. Every other page will follow it** |
| 13 | What may the public preview site show? | **Decided 22 December 2026: no sample reviews or contact details, and a clear "Preview" label** |
| 14 | Is there a real store for collection? | Switch store pickup off until confirmed. Needed for WS-005 |

**Decision 3 in full.** Remove from the home page: "12000+ Happy customers"; "500+ Products in store", until the catalogue count is verified; "48h Island-wide delivery", because delivery takes 2–4 working days for some towns; "4.8★ Average rating"; and all three named customer reviews. Nothing invented may replace them: no statistics, placeholder reviews or testimonials. Genuine reviews can be added later, when real customers provide them and agree to publication.

---

## Appendix A — All 36 defects checked

"Run" = proven by running the project's code or database rules. "Read" = proven from code.

| ID | Result | Actual impact | Class |
|---|---|---|---|
| T01 | Run, confirmed | Visitors and customers see 0 offers. Shoppers pay full price; no overcharge unless an offer is advertised | Critical fix |
| T02 | Run, confirmed | A one-use code keeps working. Harmless until T01 is fixed | Critical fix |
| T03 | Read, confirmed, wording corrected | Filters and sorting are wrong beyond 24 items. Text search is not affected | Conditional blocker |
| T04 | Run, confirmed | Customer is charged more than shown | **Blocker** |
| T05 | Run, confirmed | Customer can pay for a cancelled order. Applies to **both** gateways | **Blocker** |
| T06 | Read, confirmed | Home page rows cannot be managed | Essential |
| T07 | Run, confirmed | False "out of stock", including for the same shopper | **Blocker** |
| T08 | Read, confirmed | Password accounts cannot be recovered. Guests are unaffected | Critical fix |
| T09 | Run, confirmed | Three of ten test lines vanished without a message | Essential |
| T10 | Read, confirmed | More serious than stated: PayHere results, reset links and quote emails also use the wrong address | **Blocker** |
| T11 | Read, confirmed | Stock drifts whenever staff edit during sales; can also trigger N04 | **Blocker** |
| T12 | Read, confirmed | Buyers see photos of other items | **Blocker** |
| T13 | Run, confirmed, wording corrected | Our code sends refunds above the paid amount. Gateways normally refuse that, but our records would still be wrong | **Blocker** |
| T14 | Run, confirmed | Paid order cancelled with no refund, stock or email | **Blocker** |
| T15 | Read, confirmed | Phishing risk through our own link | Critical fix |
| T16 | Read, confirmed | Main risks are email abuse and database load. Tracking also needs the matching email or phone, so guessing is hard | Critical fix |
| T17 | Read, confirmed | Mostly items withdrawn while in a cart | Critical fix |
| T18 | Read, confirmed | A payment can be lost after one database error; N05 extends this to PayHere | **Blocker** |
| T19 | Read, confirmed | Staff only, low risk | Hardening |
| T20 | Read, confirmed | Pages can be framed by another site | Hardening |
| T21 | Read, confirmed | Sample data only, but alarming in production | Hardening |
| T22 | Read, confirmed | Wrong totals above 1,000 rows; N12 adds products beyond 200 | Essential |
| T23 | Read, confirmed | Failures are found only when a customer complains | Critical fix |
| T24 | Read, confirmed | Slower pages and higher cost, not wrong results | Optional |
| T25 | Read, confirmed | Slow images on phones, weak image search | Essential |
| T26 | Read, wording corrected | Search closes with Escape; the other pop-ups do not | Essential |
| T27 | Read, confirmed | One file can set prices and stock to 0 | Critical fix |
| T28 | Run, confirmed, wording corrected | The same points are used twice. The balance then shows 0, not a negative number | Before loyalty |
| T29 | Read, confirmed | Unknown recovery time | Critical fix |
| T30 | Read, confirmed | Any staff account can see invoices and export products | Hardening |
| T31 | Read, wording corrected | Order search only. Quote search is already safe | Essential, minor |
| T32 | Run, confirmed | The link does not exist, so the category chart cannot load | Essential, minor |
| T33 | Read, confirmed | Orders and emails do not name the variant. The order page shows only an item code | Essential |
| T34 | Read, confirmed | A broken checkout can be released | Critical fix |
| T35 | Read, confirmed | Confusion only | No task |
| T36 | Read, confirmed | Very low risk | Hardening |

## Appendix B — All 34 missing features checked

| Result | Features |
|---|---|
| **Absent** (26) | M02, M03, M04, M05, M06, M07, M08, M09, M11, M13, M14, M15, M16, M17, M18, M19, M20, M22, M23, M24, M25, M28, M30, M31, M33, M34 |
| **Partly present** (6) | See below |
| **Page text only** (2) | M10 personalised items, M32 refills |

| ID | What already exists | What is missing |
|---|---|---|
| M01 Paging | Page value and total count on `/products` | Links, category pages, filtering in the database |
| M12 WhatsApp updates | Shop number, contact links, saved customer preference | Sending |
| M21 Low-stock alerts | Dashboard list and a limit per item | Email |
| M26 District pricing | 25-district list and cash-on-delivery rules | Rates; `/shipping` already claims location pricing |
| M27 Courier booking | Courier name, tracking number and link entered by staff | Booking |
| M29 Sticky buy bar | Present on `/book-list` and `/play` | Product pages |

M05 (save for later) is covered by the wishlist. M13 was deferred by the owner. M30 is WS-002.

## Appendix C — New findings

| ID | Problem | Checked | Level | Task |
|---|---|---|---|---|
| N01 | A partial refund returns **all** items to stock, and that option is ticked by default | Run | High | AUD-06 |
| N02 | "Mark paid" is offered on unpaid online orders. It takes no stock, and a later real payment is ignored | Run | High | AUD-06 |
| N03 | Cancelling an unpaid online order leaves its stock held for good; the clean-up does not catch it | Run | High | AUD-06 |
| N04 | If stock cannot be taken at payment, the order is still marked paid and nobody is told | Run | High | WS-012 |
| N05 | Any database error while logging a payment message is treated as "already processed" | Read | High | AUD-05 |
| N06 | Cash and invoice orders cannot be refunded in the system | Run | Medium | WS-007 |
| N07 | PayHere can report more than one successful payment for an order ([PayHere docs](https://support.payhere.lk/api-&-mobile-sdk/retrieval-api)). A second or late one is ignored and its number is not kept | Run in part | High | WS-012 |
| N08 | A refund the gateway reports as failed is saved as refunded, and the customer is emailed | Run | High | AUD-06 |
| N09 | The confirmation page shows "Payment processing…" for failed and cancelled orders | Read | Medium | WS-012 |
| N10 | A free-delivery offer is lost if an offer that does not apply comes first in the list | Run | Medium | WS-010 |
| N11 | `supabase/setup.sql` lacks six delivery settings from migration 0012, so shop settings cannot be saved on a database built from it | Run | High | WS-005 |
| N12 | The admin product list and export stop at the newest 200 products, with no search | Read | Medium | AUD-11 |
| N13 | A blank price is saved as Rs 0; "1,200" in a CSV fails but is counted as updated | Read | Medium | WS-004 |
| N14 | The set-up file adds 6 sample products, 3 packs, 3 banners and 3 active offers | Run | High | WS-005 |
| N15 | "Pay online" cannot be switched off, even with no gateway | Read | Medium | WS-005 |
| N16 | The home page promises "10% off your first order" by email. No email is sent | Read | High | WS-003 |
| N17 | Cash orders have no limit and accept any phone number of seven characters. Each one takes real stock at once | Run | High | WS-006 |

**Suspected and cleared:** quotes converted twice at once (one order results); cash orders being cancelled by the hold clean-up (they are not); loyalty points lost when an order is cancelled (a database rule returns them, read only).

## Appendix D — Corrections made to earlier reports

Only factual errors were changed.

| Report | Item | Correction |
|---|---|---|
| 02 | F20, F53 | Line numbers |
| 04 | Area B | "No page 2" became "No link to page 2" |
| 07 | T03 | Page 2 exists but nothing links to it |
| 07 | T05, T08 | Line numbers |
| 07 | T13 | The button is disabled while working; the server has no guard |
| 07 | T26 | Search does close with Escape |
| 07 | T28 | Effect is points used twice, not negative balances |
| 07 | T31 | Quote search is not affected |
| 08 | Owner inputs | RCAT-02 fills the demo site only |
