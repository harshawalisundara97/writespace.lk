# 03 — Customer Storefront Gaps

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

| ID | Feature | Status | Priority | Related |
|---|---|---|---|---|
| [GAP-001](03_CUSTOMER_STOREFRONT_GAPS.md#gap-001) | Catalogue paging | BROKEN | P1 | T03, B11, proposed WS-013 |
| [GAP-002](03_CUSTOMER_STOREFRONT_GAPS.md#gap-002) | Price, stock, colour and spec filters; price sort | BROKEN | P1 | T03, proposed WS-013 |
| [GAP-003](03_CUSTOMER_STOREFRONT_GAPS.md#gap-003) | Category page filters | BROKEN | P2 | New |
| [GAP-004](03_CUSTOMER_STOREFRONT_GAPS.md#gap-004) | Quick add on product cards | BROKEN | P1 | New |
| [GAP-005](03_CUSTOMER_STOREFRONT_GAPS.md#gap-005) | Contact form | BROKEN | P0 | New |
| [GAP-006](03_CUSTOMER_STOREFRONT_GAPS.md#gap-006) | Damage-report deadline | PARTIAL | P1 | WS-003 |
| [GAP-007](03_CUSTOMER_STOREFRONT_GAPS.md#gap-007) | Policy page promises | PARTIAL | P1 | New |
| [GAP-008](03_CUSTOMER_STOREFRONT_GAPS.md#gap-008) | School list matching in Sinhala and Tamil | BROKEN | P1 | T09, proposed WS-014 |
| [GAP-009](03_CUSTOMER_STOREFRONT_GAPS.md#gap-009) | Sign-in link in header and phone menu | MISSING | P2 | New |
| [GAP-010](03_CUSTOMER_STOREFRONT_GAPS.md#gap-010) | Customer order page | PARTIAL | P2 | New |
| [GAP-011](03_CUSTOMER_STOREFRONT_GAPS.md#gap-011) | "My orders" for staff | BROKEN | P2 | New |
| [GAP-012](03_CUSTOMER_STOREFRONT_GAPS.md#gap-012) | Change email or password, export data, delete account | MISSING | P2 | M33 |
| [GAP-013](03_CUSTOMER_STOREFRONT_GAPS.md#gap-013) | Customer cancel and return requests | MISSING | P3 | M13 |
| [GAP-014](03_CUSTOMER_STOREFRONT_GAPS.md#gap-014) | Reorder | PARTIAL | P3 | New |
| [GAP-015](03_CUSTOMER_STOREFRONT_GAPS.md#gap-015) | Wishlist | PARTIAL | P3 | New |
| [GAP-016](03_CUSTOMER_STOREFRONT_GAPS.md#gap-016) | Newsletter | BLOCKED | P3 | AUD-13, BUG-11 |
| [GAP-017](03_CUSTOMER_STOREFRONT_GAPS.md#gap-017) | Unknown categories and sub-categories | PARTIAL | P3 | New |

## Details

### GAP-001

**Catalogue paging** · BROKEN · P1 · fix before: advertising

- **Problem:** Lists show 24 products and nothing links to page 2. Only `/products` reads `?page=`; category pages ignore it.
- **Evidence:** Read: `src/app/products/page.tsx:31`, `src/lib/catalog/queries.ts:240`; no paging component in `src/`
- **Business impact:** Products after the 24th cannot be browsed. Becomes P0 if any opening list has more than 24 products.
- **Solution:** Add previous/next links that keep the filters, on list and category pages.
- **Acceptance criteria:** With 60 products, all can be reached by clicking, with filters kept.
- **Dependencies:** None
- **Related IDs:** T03, B11, proposed WS-013

### GAP-002

**Price, stock, colour and spec filters; price sort** · BROKEN · P1 · fix before: advertising

- **Problem:** They run after the database has already cut the list to one page. The total is counted before filtering.
- **Evidence:** Read: `src/lib/catalog/queries.ts:240-274`
- **Business impact:** Wrong or empty results and wrong counts once a list exceeds 24.
- **Solution:** Move filtering, sorting and counting into the database query.
- **Acceptance criteria:** A filter matching only the 40th product shows it on page 1 with a total of 1.
- **Dependencies:** GAP-001
- **Related IDs:** T03, proposed WS-013

### GAP-003

**Category page filters** · BROKEN · P2 · fix before: later

- **Problem:** "Age group" is shown but does nothing; removing the price chip clears only the minimum; "Clear all" leaves the slider positions.
- **Evidence:** Read: `src/app/c/[category]/page.tsx:42`, `src/components/store/catalog-filters.tsx:141-143`
- **Business impact:** Filters look broken.
- **Solution:** Pass the age filter or hide it; clear both price values; reset sliders.
- **Acceptance criteria:** Every shown filter changes the results, and clearing restores the full list.
- **Dependencies:** GAP-002
- **Related IDs:** New

### GAP-004

**Quick add on product cards** · BROKEN · P1 · fix before: advertising

- **Problem:** The card shows the lowest variant price but adds the first variant, which may cost more or be sold out.
- **Evidence:** Read: `src/components/store/product-card.tsx:22-29,46`
- **Business impact:** Shopper gets a different price or item from the one shown.
- **Solution:** Add directly only for single-variant products; otherwise open the choice.
- **Acceptance criteria:** A product with two prices never adds an unchosen variant.
- **Dependencies:** None
- **Related IDs:** New

### GAP-005

**Contact form** · BROKEN · P0 · fix before: cash opening

- **Problem:** It says "We've received your enquiry" even when no email was sent. Messages are not stored anywhere.
- **Evidence:** Read: `src/app/api/contact/route.ts:39-50` drops `delivered`; `src/lib/email/enquiry.ts:73-79`; `src/components/store/contact-form.tsx:45-48`
- **Business impact:** Customer messages, including returns and damage reports, are lost silently.
- **Solution:** Store each enquiry in the database, show it in admin, and confirm only what really happened.
- **Acceptance criteria:** With email off, the message is still visible to staff. If saving fails, the customer sees an error.
- **Dependencies:** GAP-063
- **Related IDs:** New

### GAP-006

**Damage-report deadline** · PARTIAL · P1 · fix before: cash opening

- **Problem:** This branch's delivery page says 7 days from dispatch; returns and FAQ say 7 days from delivery. GitHub `main` and the live site already say delivery everywhere.
- **Evidence:** Read: `src/app/shipping/page.tsx:71`, `src/app/returns/page.tsx:43`. Live: `/shipping` says "7 days of delivery"
- **Business impact:** Conflicting promise, only if this branch's version is used.
- **Solution:** Keep the merged version (pull request 8).
- **Acceptance criteria:** All pages say 7 days from delivery.
- **Dependencies:** Decision on the duplicate WS-003
- **Related IDs:** WS-003

### GAP-007

**Policy page promises** · PARTIAL · P1 · fix before: cash opening

- **Problem:** Pages promise a tracking link in the dispatch email (it has only a number), automatic free-delivery offers (they do not load), and possible analytics cookies (none exist). Prices "include applicable taxes", but any tax rate set is added on top.
- **Evidence:** Read: `src/app/shipping/page.tsx:55,64`, `src/app/privacy/page.tsx:53`, `src/app/terms/page.tsx:30`, `src/lib/email/order.ts:58`, `src/lib/pricing/cart-total.ts:55`. Tax is 0 by default
- **Business impact:** Untrue statements to customers.
- **Solution:** Add the link to the email; correct the text; decide whether prices include tax.
- **Acceptance criteria:** Every promise on these pages can be shown working.
- **Dependencies:** GAP-055
- **Related IDs:** New

### GAP-008

**School list matching in Sinhala and Tamil** · BROKEN · P1 · fix before: advertising

- **Problem:** Lines in Sinhala or Tamil are dropped with no message.
- **Evidence:** Run 24 Dec: 3 Sinhala and 2 Tamil lines gave 0 results; a mixed list kept only the English line. `src/lib/booklist/match.ts:39,41,50`
- **Business impact:** The main local feature fails in local languages, and missing items go unnoticed.
- **Solution:** Accept all letters, use the synonym table, and list any line not understood.
- **Acceptance criteria:** Every pasted line appears as matched or not matched.
- **Dependencies:** Native-language review
- **Related IDs:** T09, proposed WS-014

### GAP-009

**Sign-in link in header and phone menu** · MISSING · P2 · fix before: later

- **Problem:** No account or sign-in link in the header. The footer drops "Track order" and "Promotions" once contact details are set.
- **Evidence:** Read: `src/components/store/header.tsx`, `src/components/store/site-footer.tsx:51-68`
- **Business impact:** Customers cannot easily find their orders.
- **Solution:** Add an account link; always show tracking.
- **Acceptance criteria:** Both are reachable from every page on a phone.
- **Dependencies:** None
- **Related IDs:** New

### GAP-010

**Customer order page** · PARTIAL · P2 · fix before: later

- **Problem:** No cash fee, points discount, gift wrap or courier link, so lines do not add up. Cash orders show "Awaiting payment".
- **Evidence:** Read: `src/lib/account/queries.ts:25`, `src/app/account/orders/[id]/page.tsx:31-47`
- **Business impact:** Confusion and support questions.
- **Solution:** Show every charge, the courier link and clear cash-order wording.
- **Acceptance criteria:** Lines add up to the total for every payment type.
- **Dependencies:** None
- **Related IDs:** New

### GAP-011

**"My orders" for staff** · BROKEN · P2 · fix before: later

- **Problem:** The query has no customer filter and the access rule lets staff read all orders, so staff see everyone's orders as their own.
- **Evidence:** Read: `src/lib/account/queries.ts:11,24`, `supabase/migrations/0002_rls.sql:74`. Not run
- **Business impact:** Confusing, and exposes customer data to any staff account.
- **Solution:** Filter by the signed-in customer.
- **Acceptance criteria:** A staff member sees only their own purchases.
- **Dependencies:** None
- **Related IDs:** New

### GAP-012

**Change email or password, export data, delete account** · MISSING · P2 · fix before: later

- **Problem:** None exists. The privacy page tells customers they may ask for deletion.
- **Evidence:** Read: no such action in `src/lib/account` or `src/lib/auth`
- **Business impact:** Manual work and data-protection exposure; the earlier audit notes duties from 1 January 2027.
- **Solution:** Add email and password change first, then export and deletion.
- **Acceptance criteria:** A customer can do each without staff help.
- **Dependencies:** GAP-065, GAP-061
- **Related IDs:** M33

### GAP-013

**Customer cancel and return requests** · MISSING · P3 · fix before: later

- **Problem:** Not built. The owner deferred it on purpose.
- **Evidence:** `docs/CUSTOMER_ENHANCEMENTS_PLAN.md`
- **Business impact:** Staff handle requests by message.
- **Solution:** Review after opening.
- **Acceptance criteria:** Owner decision recorded.
- **Dependencies:** Owner
- **Related IDs:** M13

### GAP-014

**Reorder** · PARTIAL · P3 · fix before: later

- **Problem:** Reports "Added 0 items" as success when nothing is available.
- **Evidence:** Read: `src/components/account/reorder-button.tsx`
- **Business impact:** Misleading.
- **Solution:** Say what could not be added.
- **Acceptance criteria:** With all items sold out, the message says so.
- **Dependencies:** None
- **Related IDs:** New

### GAP-015

**Wishlist** · PARTIAL · P3 · fix before: later

- **Problem:** Stays in the browser after sign-out; removed items can return; prices are old copies.
- **Evidence:** Read: `src/components/store/wishlist-provider.tsx:45-60`
- **Business impact:** Shared-device privacy and stale prices.
- **Solution:** Clear on sign-out and load current prices.
- **Acceptance criteria:** After sign-out the list is empty.
- **Dependencies:** None
- **Related IDs:** New

### GAP-016

**Newsletter** · BLOCKED · P3 · fix before: later

- **Problem:** Saves nothing. The box is hidden while the owner decides.
- **Evidence:** Read: newsletter action; AUD-13 on hold
- **Business impact:** No mailing list.
- **Solution:** Store sign-ups with consent, or remove it.
- **Acceptance criteria:** A sign-up is stored, or no box exists.
- **Dependencies:** Owner decision
- **Related IDs:** AUD-13, BUG-11

### GAP-017

**Unknown categories and sub-categories** · PARTIAL · P3 · fix before: later

- **Problem:** An unknown category on the product list shows all products; parent pages leave out sub-category items.
- **Evidence:** Read: `src/lib/catalog/queries.ts`
- **Business impact:** Wrong lists.
- **Solution:** Show "not found" and include child categories.
- **Acceptance criteria:** An unknown category never lists all products.
- **Dependencies:** None
- **Related IDs:** New
