# 05 — Admin Gaps

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

| ID | Feature | Status | Priority | Related |
|---|---|---|---|---|
| [GAP-037](05_ADMIN_GAPS.md#gap-037) | Saving a product | BROKEN | P0 | T11, N13, WS-004 |
| [GAP-038](05_ADMIN_GAPS.md#gap-038) | CSV import | BROKEN | P0 | T27, N13, WS-004 |
| [GAP-039](05_ADMIN_GAPS.md#gap-039) | Stock adjustment | PARTIAL | P1 | WS-004 |
| [GAP-040](05_ADMIN_GAPS.md#gap-040) | Staff permissions on admin pages | BROKEN | P1 | T30, SEC-11, AUD-12 |
| [GAP-041](05_ADMIN_GAPS.md#gap-041) | New-order alert to staff | MISSING | P1 | New |
| [GAP-042](05_ADMIN_GAPS.md#gap-042) | Admin lists | PARTIAL | P1 | T22, N12, AUD-11 |
| [GAP-043](05_ADMIN_GAPS.md#gap-043) | Dashboard and reports | PARTIAL | P1 | T22, T32, AUD-11 |
| [GAP-044](05_ADMIN_GAPS.md#gap-044) | Promotion admin | BROKEN | P1 | New |
| [GAP-045](05_ADMIN_GAPS.md#gap-045) | Banner placements | BROKEN | P2 | New |
| [GAP-046](05_ADMIN_GAPS.md#gap-046) | Offer and banner dates | BROKEN | P2 | New |
| [GAP-047](05_ADMIN_GAPS.md#gap-047) | Adding products to collections | MISSING | P2 | T06, proposed WS-015 |
| [GAP-048](05_ADMIN_GAPS.md#gap-048) | Order search | BROKEN | P2 | T31, SEC-12, AUD-11 |
| [GAP-049](05_ADMIN_GAPS.md#gap-049) | Silent admin failures | PARTIAL | P2 | New |
| [GAP-050](05_ADMIN_GAPS.md#gap-050) | Saving packs and book lists | PARTIAL | P2 | New |
| [GAP-051](05_ADMIN_GAPS.md#gap-051) | Pack-price note in admin | UNVERIFIED | P2 | WS-003 |
| [GAP-052](05_ADMIN_GAPS.md#gap-052) | Low-stock alerts | MISSING | P3 | M21 |

## Details

### GAP-037

**Saving a product** · BROKEN · P0 · fix before: cash opening

- **Problem:** Stock is overwritten with the number from when the form opened, with no history. Search text is cleared, a blank price becomes Rs 0, and variant errors are ignored.
- **Evidence:** Read: `src/lib/admin/product-actions.ts:21,51`; `src/components/admin/product-form.tsx:98,105`
- **Business impact:** Lost stock counts, free products, lost search text.
- **Solution:** Save stock as a recorded change; validate prices; keep search text; report errors.
- **Acceptance criteria:** A sale made during editing is kept; a blank price is refused.
- **Dependencies:** None
- **Related IDs:** T11, N13, WS-004

### GAP-038

**CSV import** · BROKEN · P0 · fix before: cash opening

- **Problem:** Blank cells reset price or stock to 0 or unpublish. "1,200" fails but counts as updated.
- **Evidence:** Read: `src/lib/admin/csv-actions.ts:62-78`
- **Business impact:** One bad file can empty the shop. Do not use it until fixed.
- **Solution:** Blank means no change; check all rows first and list errors.
- **Acceptance criteria:** Only valid cells change; bad rows are listed.
- **Dependencies:** GAP-037
- **Related IDs:** T27, N13, WS-004

### GAP-039

**Stock adjustment** · PARTIAL · P1 · fix before: cash opening

- **Problem:** Reads then overwrites, so a sale in between is lost. Can go below held stock. No reason field, history view or search.
- **Evidence:** Read: `src/lib/admin/inventory-actions.ts:8-34`; `src/components/admin/inventory-table.tsx:25`
- **Business impact:** Wrong stock.
- **Solution:** Use the same recorded stock change with a reason.
- **Acceptance criteria:** Stock cannot go below held units; each change shows who and why.
- **Dependencies:** GAP-037
- **Related IDs:** WS-004

### GAP-040

**Staff permissions on admin pages** · BROKEN · P1 · fix before: cash opening

- **Problem:** Most pages check only "is staff". Any staff account can open customers, orders, dashboard revenue, invoices and the product export by typing the address. Saving is checked.
- **Evidence:** Read: `src/app/admin/layout.tsx:14`; no check in customers, orders, inventory, refunds or settings pages; `src/app/admin/orders/[id]/invoice/route.ts:15`; `src/app/api/admin/products/export/route.ts:14`
- **Business impact:** Customer data is exposed to staff who should not see it.
- **Solution:** Check the matching permission on every page and export.
- **Acceptance criteria:** Staff with only product permission are refused on customers, orders and invoices.
- **Dependencies:** None
- **Related IDs:** T30, SEC-11, AUD-12

### GAP-041

**New-order alert to staff** · MISSING · P1 · fix before: cash opening

- **Problem:** No staff email on a new order was found.
- **Evidence:** Read: searched `src/lib/checkout`, `src/lib/payments`, `src/lib/email`
- **Business impact:** Orders wait until someone looks.
- **Solution:** Email the shop inbox on each order.
- **Acceptance criteria:** A test order sends one staff alert.
- **Dependencies:** GAP-063
- **Related IDs:** New

### GAP-042

**Admin lists** · PARTIAL · P1 · fix before: advertising

- **Problem:** Orders stop at 100; customers and products at 200; no paging or notice. No product search. Partly refunded orders cannot be filtered.
- **Evidence:** Read: `src/lib/admin/queries.ts:97,134`; `src/lib/admin/customer-queries.ts:15`
- **Business impact:** Older orders become unreachable by browsing.
- **Solution:** Add paging and search.
- **Acceptance criteria:** The 101st order can be opened from the list.
- **Dependencies:** None
- **Related IDs:** T22, N12, AUD-11

### GAP-043

**Dashboard and reports** · PARTIAL · P1 · fix before: advertising

- **Problem:** Refunds are not subtracted, partly refunded orders vanish from dashboard revenue, days are UTC, top products include cancelled orders, and rows are cut at API limits.
- **Evidence:** Read: `src/lib/admin/queries.ts:6,22,67-71`; `src/lib/admin/reports.ts`. Not run at scale
- **Business impact:** Wrong business figures.
- **Solution:** Calculate in the database using Sri Lanka days.
- **Acceptance criteria:** Totals match a hand-checked set with refunds and over 1,000 orders.
- **Dependencies:** None
- **Related IDs:** T22, T32, AUD-11

### GAP-044

**Promotion admin** · BROKEN · P1 · fix before: advertising

- **Problem:** No fields for usage limits, and saving clears existing ones. "Buy X get Y" has no quantity fields, so it gives nothing. Editing a banner here clears its dates.
- **Evidence:** Run 24 Dec: "Buy X get Y" as saved gave 0; quantities are stripped. Read: `src/components/admin/promotions-manager.tsx:16-50`; `src/lib/admin/promo-actions.ts:19-22,62`
- **Business impact:** Offers fail or run without limits.
- **Solution:** Add the fields, or hide the type; remove the second banner editor.
- **Acceptance criteria:** Saving an offer changes only edited fields; "Buy 2 get 1" works in the cart.
- **Dependencies:** GAP-056
- **Related IDs:** New

### GAP-045

**Banner placements** · BROKEN · P2 · fix before: later

- **Problem:** "Home ad" banners cannot be saved. "Category" banners can be saved but are never shown.
- **Evidence:** Run 24 Dec: `home_ad` refused by validation. Read: `src/lib/validation/admin.ts:147`; `src/components/admin/banners-manager.tsx:14-19`
- **Business impact:** Staff cannot manage a home page section.
- **Solution:** Allow `home_ad`; show or remove "Category".
- **Acceptance criteria:** Every placement on offer saves and appears.
- **Dependencies:** None
- **Related IDs:** New

### GAP-046

**Offer and banner dates** · BROKEN · P2 · fix before: later

- **Problem:** Times are saved as if UTC, so they are 5.5 hours late.
- **Evidence:** Read: `src/components/admin/promotions-manager.tsx:96-97`; `src/lib/admin/promo-actions.ts:22`
- **Business impact:** Offers start and end at the wrong time.
- **Solution:** Treat entered times as Sri Lanka time.
- **Acceptance criteria:** An offer set for 9:00 starts at 9:00 in Colombo.
- **Dependencies:** None
- **Related IDs:** New

### GAP-047

**Adding products to collections** · MISSING · P2 · fix before: later

- **Problem:** Staff can create collections but cannot add products to them.
- **Evidence:** Read: `product_collections` is only read in `src/lib/catalog/queries.ts:134`; nothing writes it
- **Business impact:** "Deals", "New arrivals" and "Back to school" cannot be managed.
- **Solution:** Add a product picker.
- **Acceptance criteria:** A product added in admin appears on the home page.
- **Dependencies:** None
- **Related IDs:** T06, proposed WS-015

### GAP-048

**Order search** · BROKEN · P2 · fix before: later

- **Problem:** Commas or brackets break the search.
- **Evidence:** Read: `src/lib/admin/queries.ts:99`
- **Business impact:** Failed searches.
- **Solution:** Escape the text.
- **Acceptance criteria:** Searching "a,b" returns a normal result.
- **Dependencies:** None
- **Related IDs:** T31, SEC-12, AUD-11

### GAP-049

**Silent admin failures** · PARTIAL · P2 · fix before: later

- **Problem:** Deleting or unpublishing a product and blocking a customer ignore errors. Deleting a product that is in a cart fails unseen.
- **Evidence:** Read: `src/lib/admin/product-actions.ts:71-90`; `src/lib/admin/customer-actions.ts`
- **Business impact:** Staff believe it worked.
- **Solution:** Check and show errors.
- **Acceptance criteria:** A failed delete shows why.
- **Dependencies:** None
- **Related IDs:** New

### GAP-050

**Saving packs and book lists** · PARTIAL · P2 · fix before: later

- **Problem:** Old lines are deleted before new ones are added.
- **Evidence:** Read: `src/lib/admin/bundle-actions.ts:55-59` and the book-list save
- **Business impact:** A failed save empties the pack or list.
- **Solution:** Save in one database step.
- **Acceptance criteria:** A forced failure leaves the old lines.
- **Dependencies:** None
- **Related IDs:** New

### GAP-051

**Pack-price note in admin** · UNVERIFIED · P2 · fix before: later

- **Problem:** Added by this branch's WS-003 copy and never viewed in a browser.
- **Evidence:** `src/components/admin/bundles-manager.tsx`
- **Business impact:** Staff may misread the pack price.
- **Solution:** View it, or drop it with the duplicate WS-003.
- **Acceptance criteria:** Seen on desktop and phone.
- **Dependencies:** Decision on the duplicate WS-003
- **Related IDs:** WS-003

### GAP-052

**Low-stock alerts** · MISSING · P3 · fix before: later

- **Problem:** Staff get no message.
- **Evidence:** `02_EXISTING_FEATURE_INVENTORY.md` M21
- **Business impact:** Items sell out unnoticed.
- **Solution:** Daily email.
- **Acceptance criteria:** Items under the limit appear in one daily email.
- **Dependencies:** GAP-063
- **Related IDs:** M21
