# 06 — Database and Business-Logic Gaps

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

| ID | Feature | Status | Priority | Related |
|---|---|---|---|---|
| [GAP-053](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-053) | Real Supabase | BLOCKED | P0 | WS-005 |
| [GAP-054](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-054) | Database set-up file | BROKEN | P0 | N11, N14, WS-005 |
| [GAP-055](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-055) | Offers for shoppers | BROKEN | P1 | T01, proposed WS-010 |
| [GAP-056](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-056) | Offer limits | BROKEN | P1 | T02, BUG-03, AUD-07 |
| [GAP-057](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-057) | Combined offers | BROKEN | P2 | N10, proposed WS-010 |
| [GAP-058](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-058) | Pack pricing | PARTIAL | P2 | T04, proposed WS-011 |
| [GAP-059](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-059) | Loyalty points | PARTIAL | P2 | T28, BUG-13, AUD-08 |
| [GAP-060](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-060) | Backup and restore | MISSING | P1 | T29, proposed WS-008 |
| [GAP-061](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-061) | Deleting users and variants | BROKEN | P2 | New |
| [GAP-062](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-062) | Direct staff writes | PARTIAL | P2 | New |

## Details

### GAP-053

**Real Supabase** · BLOCKED · P0 · fix before: cash opening

- **Problem:** No production project was available, and Docker was off, so nothing was run on a real database this session. WS-003 used a stand-in.
- **Evidence:** No `.env.local`; `PROGRESS.md`
- **Business impact:** Access rules, stock and orders are unproven on the current code.
- **Solution:** Set up a test project and run the checklist in document 09.
- **Acceptance criteria:** Every checklist item has a result.
- **Dependencies:** Owner: Supabase project
- **Related IDs:** WS-005

### GAP-054

**Database set-up file** · BROKEN · P0 · fix before: cash opening

- **Problem:** `setup.sql` lacks the six delivery columns from migration `0012`, so shop settings cannot be saved. It also adds sample products, packs and active offers.
- **Evidence:** Checked 24 Dec: 0 matches for all six columns, while `src/lib/admin/settings-actions.ts:18` writes them. Audit run
- **Business impact:** A new database is broken and sells sample goods.
- **Solution:** Add the columns, split out sample data, and test that both routes match.
- **Acceptance criteria:** Both routes give the same schema and no sample data in production.
- **Dependencies:** None
- **Related IDs:** N11, N14, WS-005

### GAP-055

**Offers for shoppers** · BROKEN · P1 · fix before: advertising

- **Problem:** Only staff may read promotions, but the shop reads them as the visitor.
- **Evidence:** Read: `supabase/migrations/0002_rls.sql:94`; `src/lib/catalog/queries.ts:117-126`. Audit run
- **Business impact:** Codes, automatic offers and free-delivery offers never apply.
- **Solution:** Load active offers on the server without exposing codes.
- **Acceptance criteria:** A guest gets a valid offer and cannot list codes.
- **Dependencies:** GAP-054 first: fixing this switches on the sample offers
- **Related IDs:** T01, proposed WS-010

### GAP-056

**Offer limits** · BROKEN · P1 · fix before: advertising

- **Problem:** Use counts are never passed or recorded.
- **Evidence:** Run 24 Dec: limit 1 still discounts without a count, and stops with one. Nothing writes `promotion_redemptions`
- **Business impact:** "First 100 customers" is unlimited.
- **Solution:** Record each use with the order and check it.
- **Acceptance criteria:** The use after the limit is refused, even at the same moment.
- **Dependencies:** GAP-055
- **Related IDs:** T02, BUG-03, AUD-07

### GAP-057

**Combined offers** · BROKEN · P2 · fix before: later

- **Problem:** A free-delivery offer is lost when another non-combining offer comes first, even if that one does not apply.
- **Evidence:** Read: `src/lib/pricing/promotions-engine.ts:115-122`. Audit run
- **Business impact:** Promised free delivery is missing.
- **Solution:** Compare the real value of both.
- **Acceptance criteria:** The better offer wins in any order.
- **Dependencies:** GAP-055
- **Related IDs:** N10, proposed WS-010

### GAP-058

**Pack pricing** · PARTIAL · P2 · fix before: later

- **Problem:** A pack price can be saved but the item total is charged. The shop now shows the item total.
- **Evidence:** Read: `bundle_price_minor` is unused in cart, checkout and pricing
- **Business impact:** Packs cannot offer a saving.
- **Solution:** Charge the pack price as its own cart rule.
- **Acceptance criteria:** Shown and charged price match with a saving.
- **Dependencies:** Owner decision
- **Related IDs:** T04, proposed WS-011

### GAP-059

**Loyalty points** · PARTIAL · P2 · fix before: later

- **Problem:** Two checkouts at once can spend the same points. Off by default.
- **Evidence:** Read: `src/lib/checkout/actions.ts`
- **Business impact:** Discount given twice.
- **Solution:** Lock the balance when spending.
- **Acceptance criteria:** Two simultaneous checkouts spend points once.
- **Dependencies:** None
- **Related IDs:** T28, BUG-13, AUD-08

### GAP-060

**Backup and restore** · MISSING · P1 · fix before: advertising

- **Problem:** No instructions and no tested restore.
- **Evidence:** None in `docs/` or `README.md`
- **Business impact:** Unknown recovery after data loss.
- **Solution:** Write a guide and practise once.
- **Acceptance criteria:** A restore is done and timed.
- **Dependencies:** GAP-053
- **Related IDs:** T29, proposed WS-008

### GAP-061

**Deleting users and variants** · BROKEN · P2 · fix before: later

- **Problem:** Deleting a user with activity, stock or refund records is blocked. Deleting a variant removes its stock history.
- **Evidence:** Read: `supabase/migrations/0001_schema.sql`
- **Business impact:** Deletion requests fail and history is lost.
- **Solution:** Keep records but remove personal links; archive variants.
- **Acceptance criteria:** A staff user can be removed with history kept.
- **Dependencies:** None
- **Related IDs:** New

### GAP-062

**Direct staff writes** · PARTIAL · P2 · fix before: later

- **Problem:** Staff can change orders, refunds and stock directly through the database API, skipping the app's rules and log. Stock levels and draft pack contents are public.
- **Evidence:** Read: `supabase/migrations/0002_rls.sql`, `0008_bundles.sql`
- **Business impact:** Changes without a trace.
- **Solution:** Remove direct write rules and route through the server.
- **Acceptance criteria:** A direct update by staff is refused.
- **Dependencies:** GAP-053
- **Related IDs:** New
