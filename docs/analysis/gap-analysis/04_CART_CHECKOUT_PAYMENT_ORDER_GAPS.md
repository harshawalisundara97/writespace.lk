# 04 — Cart, Checkout, Payment and Order Gaps

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

| ID | Feature | Status | Priority | Related |
|---|---|---|---|---|
| [GAP-018](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-018) | Online payment at checkout | PARTIAL | P0 | N15, WS-005 |
| [GAP-019](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-019) | Orders cash cannot cover | MISSING | P0 | WS-005 |
| [GAP-020](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-020) | Fake cash-order protection | MISSING | P0 | N17, B12, WS-006 |
| [GAP-021](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-021) | Real cart and checkout | UNVERIFIED | P0 | WS-009 proposed |
| [GAP-022](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-022) | Duplicate-order protection | MISSING | P1 | New |
| [GAP-023](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-023) | Declined and late payments | BROKEN | P0 | T05, N04, N07, B02 |
| [GAP-024](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-024) | Unpaid stock holds | BROKEN | P0 | T07, BUG-02, AUD-05 |
| [GAP-025](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-025) | Payment messages | BROKEN | P0 | T18, N05, AUD-05 |
| [GAP-026](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-026) | Online refunds | BROKEN | P0 | T13, N01, N08, AUD-06 |
| [GAP-027](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-027) | Cancel and "Mark paid" on online orders | BROKEN | P0 | T14, N02, N03, AUD-06 |
| [GAP-028](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-028) | Cash and invoice refunds | MISSING | P1 | N06, proposed WS-007 |
| [GAP-029](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-029) | PayHere and Stripe | BLOCKED | P0 | R09, TASK-NEXT-001d |
| [GAP-030](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-030) | Confirmation page | BROKEN | P1 | N09 |
| [GAP-031](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-031) | Order status changes | PARTIAL | P1 | New |
| [GAP-032](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-032) | Withdrawn items | BROKEN | P1 | T17, BUG-08, AUD-08 |
| [GAP-033](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-033) | Quote to order | PARTIAL | P2 | New |
| [GAP-034](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-034) | Promo code and cart messages | PARTIAL | P2 | New |
| [GAP-035](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-035) | District and variant on orders | PARTIAL | P2 | T33, proposed WS-017 |
| [GAP-036](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-036) | Order numbers | PARTIAL | P2 | New |

## Details

### GAP-018

**Online payment at checkout** · PARTIAL · P0 · fix before: cash opening

- **Problem:** "Pay online" is always shown and is the default. It cannot be turned off, and the server accepts it.
- **Evidence:** Read: `src/components/checkout/checkout-client.tsx:62,278`; `src/lib/checkout/actions.ts:76`. Audit run: server accepted an online order
- **Business impact:** Shoppers reach a payment step that has never worked. Failed orders hold stock.
- **Solution:** Add a cash-only setting that hides it and refuses it on the server.
- **Acceptance criteria:** With it off, a direct online request is refused and holds no stock.
- **Dependencies:** None
- **Related IDs:** N15, WS-005

### GAP-019

**Orders cash cannot cover** · MISSING · P0 · fix before: cash opening

- **Problem:** Above the cash limit (Rs 25,000 by default) or outside cash districts there is no way to pay once online payment is off.
- **Evidence:** Read: `src/lib/checkout/cod.ts`; migration `0011`/`0014` defaults
- **Business impact:** Largest orders are lost.
- **Solution:** Send these shoppers to the quote page.
- **Acceptance criteria:** A Rs 26,000 order shows the quote option.
- **Dependencies:** GAP-018
- **Related IDs:** WS-005

### GAP-020

**Fake cash-order protection** · MISSING · P0 · fix before: cash opening

- **Problem:** Any 7 to 20 characters pass as a phone number, there is no order limit, and stock is taken at once.
- **Evidence:** Read: `src/lib/validation/checkout.ts:9`. Audit run: 10 orders from `0000000` emptied 100 units
- **Business impact:** One visitor can empty the shop.
- **Solution:** Check Sri Lankan numbers, limit unconfirmed orders, and require confirmation before packing.
- **Acceptance criteria:** `0000000` is refused; orders over the limit take no stock.
- **Dependencies:** None
- **Related IDs:** N17, B12, WS-006

### GAP-021

**Real cart and checkout** · UNVERIFIED · P0 · fix before: cash opening

- **Problem:** Not run in a browser against a real database this session. Demo mode cannot run them. One browser test fails for this reason and the checkout test is an empty placeholder.
- **Evidence:** `tests/e2e/storefront.spec.ts:15,30`. Older local runs are recorded in `PROGRESS.md` (28 Nov)
- **Business impact:** The main sales path is unproven on the current code.
- **Solution:** Test cash delivery, pickup, limits and guest orders on real Supabase.
- **Acceptance criteria:** All cases pass with evidence saved.
- **Dependencies:** GAP-053
- **Related IDs:** WS-009 proposed

### GAP-022

**Duplicate-order protection** · MISSING · P1 · fix before: advertising

- **Problem:** A new random key is made on every call, so a repeated request makes another order.
- **Evidence:** Read: `src/lib/checkout/actions.ts:101`
- **Business impact:** Double orders and double stock.
- **Solution:** Create the key once per checkout and reuse it.
- **Acceptance criteria:** Two identical submissions give one order.
- **Dependencies:** None
- **Related IDs:** New

### GAP-023

**Declined and late payments** · BROKEN · P0 · fix before: online payment

- **Problem:** A declined card cancels the order; a later success is ignored. Stock errors at payment are ignored too.
- **Evidence:** Read: `src/app/api/webhooks/stripe/route.ts:34`, `src/lib/payments/order-payment.ts:27,32,61`. Audit run
- **Business impact:** Customer is charged with no order.
- **Solution:** Keep the order open after a decline; alert staff to late or unstockable payments.
- **Acceptance criteria:** Decline then pay gives one paid order; a late payment raises an alert.
- **Dependencies:** GAP-024
- **Related IDs:** T05, N04, N07, B02

### GAP-024

**Unpaid stock holds** · BROKEN · P0 · fix before: online payment

- **Problem:** The clean-up function has no caller.
- **Evidence:** Read: `supabase/migrations/0003_functions.sql`; `vercel.json` has only the cart email job. Audit run
- **Business impact:** Items look sold out; a shopper is blocked by their own hold.
- **Solution:** Run the clean-up every few minutes.
- **Acceptance criteria:** An abandoned order's stock returns within minutes of expiry.
- **Dependencies:** Hosting plan with frequent jobs
- **Related IDs:** T07, BUG-02, AUD-05

### GAP-025

**Payment messages** · BROKEN · P0 · fix before: online payment

- **Problem:** If handling fails once, the event stays marked as seen and is never processed. Stripe amount and currency are not checked.
- **Evidence:** Read: `src/app/api/webhooks/stripe/route.ts:26-41`; `src/app/api/webhooks/payhere/route.ts:31`
- **Business impact:** Paid orders stay unpaid.
- **Solution:** Mark as done only after success; compare amount and currency.
- **Acceptance criteria:** A failed event succeeds on retry; a wrong amount is refused.
- **Dependencies:** None
- **Related IDs:** T18, N05, AUD-05

### GAP-026

**Online refunds** · BROKEN · P0 · fix before: online payment

- **Problem:** Checked against the order total, not what is left; a partial refund can restock every item; a failed gateway refund is saved as done.
- **Evidence:** Read: `src/lib/admin/order-actions.ts:97-152`. Audit run
- **Business impact:** Over-refunding and wrong stock.
- **Solution:** Track the remainder, choose items to restock, and record the true result.
- **Acceptance criteria:** Two 60% refunds: the second is refused. A failed refund stays failed.
- **Dependencies:** None
- **Related IDs:** T13, N01, N08, AUD-06

### GAP-027

**Cancel and "Mark paid" on online orders** · BROKEN · P0 · fix before: online payment

- **Problem:** Cancelling gives no refund and returns no stock. "Mark paid" takes no stock and blocks the real payment.
- **Evidence:** Read: `src/lib/admin/order-actions.ts:12-51`. Audit run
- **Business impact:** Lost money and stock.
- **Solution:** Release or restock on cancel, prompt a refund, and remove "Mark paid" for unpaid online orders.
- **Acceptance criteria:** Cancelling returns stock once and leaves no unnoticed payment.
- **Dependencies:** GAP-026
- **Related IDs:** T14, N02, N03, AUD-06

### GAP-028

**Cash and invoice refunds** · MISSING · P1 · fix before: advertising

- **Problem:** The system refuses them because there is no gateway payment. The policy promises bank-transfer refunds.
- **Evidence:** Read: `src/lib/admin/order-actions.ts:111-112`. Audit run
- **Business impact:** No record of money returned.
- **Solution:** Add a "refunded by bank transfer" record without storing bank details.
- **Acceptance criteria:** A cash refund appears in the order, reports and activity log.
- **Dependencies:** GAP-026
- **Related IDs:** N06, proposed WS-007

### GAP-029

**PayHere and Stripe** · BLOCKED · P0 · fix before: online payment

- **Problem:** Never run end to end; needs merchant accounts. The audit notes Stripe does not list Sri Lanka.
- **Evidence:** `PROGRESS.md:55`; unit tests only
- **Business impact:** Online payment is unproven.
- **Solution:** Run pay, decline, cancel, late payment and refund in the sandbox.
- **Acceptance criteria:** All five cases have evidence.
- **Dependencies:** Merchant account; GAP-023, GAP-024, GAP-025, GAP-026
- **Related IDs:** R09, TASK-NEXT-001d

### GAP-030

**Confirmation page** · BROKEN · P1 · fix before: cash opening

- **Problem:** Cancelled, failed and invoice orders say "Payment processing…". Some charges are missing from the summary. Paid orders say "emailed" without knowing.
- **Evidence:** Read: `src/app/checkout/confirmation/[orderId]/page.tsx:37-50`
- **Business impact:** Customers think a dead order is alive.
- **Solution:** One clear message per state, with all charges.
- **Acceptance criteria:** Each status shows correct wording, and lines add up.
- **Dependencies:** None
- **Related IDs:** N09

### GAP-031

**Order status changes** · PARTIAL · P1 · fix before: cash opening

- **Problem:** The update is not tied to the current status, errors are ignored, and Cancel asks for no confirmation.
- **Evidence:** Read: `src/lib/admin/order-actions.ts:12-60`; `src/components/admin/order-controls.tsx`. The audit warns two cancellations return stock twice
- **Business impact:** Wrong stock and wrong emails.
- **Solution:** Update only from the expected status; stop on error; confirm Cancel.
- **Acceptance criteria:** Two simultaneous cancels return stock once.
- **Dependencies:** None
- **Related IDs:** New

### GAP-032

**Withdrawn items** · BROKEN · P1 · fix before: advertising

- **Problem:** Draft, archived and inactive items can be added and bought.
- **Evidence:** Read: `src/lib/cart/actions.ts:104-131`
- **Business impact:** Withdrawn items are sold.
- **Solution:** Check status in cart and checkout.
- **Acceptance criteria:** A withdrawn item is refused at both steps.
- **Dependencies:** None
- **Related IDs:** T17, BUG-08, AUD-08

### GAP-033

**Quote to order** · PARTIAL · P2 · fix before: later

- **Problem:** Two conversions at once take stock twice; item and payment save errors are ignored. "We've emailed a copy" always shows.
- **Evidence:** Read: `src/lib/admin/quote-actions.ts:100-143`; `src/components/store/quote-request.tsx:42`
- **Business impact:** Wrong stock and incomplete orders.
- **Solution:** Do it in one database step; report true email status.
- **Acceptance criteria:** Two conversions give one order.
- **Dependencies:** None
- **Related IDs:** New

### GAP-034

**Promo code and cart messages** · PARTIAL · P2 · fix before: later

- **Problem:** A wrong code gives no message. Cart save errors are ignored.
- **Evidence:** Read: `src/lib/cart/actions.ts:161-187`; `src/components/cart/cart-drawer.tsx`
- **Business impact:** Shoppers think a code or change worked.
- **Solution:** Return and show the reason.
- **Acceptance criteria:** A wrong code shows why.
- **Dependencies:** GAP-055
- **Related IDs:** New

### GAP-035

**District and variant on orders** · PARTIAL · P2 · fix before: later

- **Problem:** District is asked only for cash orders. Order lines store no variant name, only product name and SKU.
- **Evidence:** Read: `src/components/checkout/checkout-client.tsx:207`; `supabase/migrations/0001_schema.sql:246-255`
- **Business impact:** Delivery and packing mistakes.
- **Solution:** Save both on every order.
- **Acceptance criteria:** The packing view shows district and variant.
- **Dependencies:** None
- **Related IDs:** T33, proposed WS-017

### GAP-036

**Order numbers** · PARTIAL · P2 · fix before: later

- **Problem:** Four random digits per day; a clash makes the order fail. The date is UTC.
- **Evidence:** Read: `src/lib/checkout/actions.ts`
- **Business impact:** Occasional failed orders as sales grow.
- **Solution:** Use the existing database sequence function or retry.
- **Acceptance criteria:** 10,000 orders in a day never clash.
- **Dependencies:** None
- **Related IDs:** New
