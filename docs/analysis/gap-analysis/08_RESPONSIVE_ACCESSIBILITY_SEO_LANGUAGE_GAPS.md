# 08 — Responsive, Accessibility, SEO and Language Gaps

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

| ID | Feature | Status | Priority | Related |
|---|---|---|---|---|
| [GAP-078](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-078) | Site address | BROKEN | P0 | T10, WS-005 |
| [GAP-079](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-079) | Sinhala and Tamil wording | BLOCKED | P0 | TASK-NEXT-010d, WS-005 |
| [GAP-080](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-080) | Translation coverage | PARTIAL | P2 | Proposed WS-023 |
| [GAP-081](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-081) | Keyboard and screen-reader use | PARTIAL | P2 | T26, proposed WS-020 |
| [GAP-082](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-082) | Quick add on phones | PARTIAL | P2 | New |
| [GAP-083](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-083) | Colour contrast | PARTIAL | P2 | New |
| [GAP-084](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-084) | Product images | PARTIAL | P2 | T25, IMP-01, AUD-14 |
| [GAP-085](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-085) | Search listing data | PARTIAL | P2 | Proposed WS-022 |
| [GAP-086](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-086) | Page caching | PARTIAL | P3 | T24 |
| [GAP-087](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-087) | Phones, tablets and other browsers | UNVERIFIED | P2 | New |

## Details

### GAP-078

**Site address** · BROKEN · P0 · fix before: cash opening

- **Problem:** Falls back to `localhost:3000` in 13 places.
- **Evidence:** Live 24 Dec: robots, sitemap and canonical all say localhost
- **Business impact:** Search engines cannot index the shop. Payment and email links would be wrong.
- **Solution:** Set the address, and stop production start without it.
- **Acceptance criteria:** No localhost on the live site.
- **Dependencies:** Owner: final address
- **Related IDs:** T10, WS-005

### GAP-079

**Sinhala and Tamil wording** · BLOCKED · P0 · fix before: cash opening

- **Problem:** The text is machine-drafted. The project's own rule is native review before launch.
- **Evidence:** `src/lib/i18n/dictionaries.ts:2`
- **Business impact:** Mistakes in customers' own languages.
- **Solution:** Get a review, or hide the language switch at opening.
- **Acceptance criteria:** Reviewer sign-off, or the switch is hidden.
- **Dependencies:** Owner: reviewers
- **Related IDs:** TASK-NEXT-010d, WS-005

### GAP-080

**Translation coverage** · PARTIAL · P2 · fix before: later

- **Problem:** 81 of 88 customer screen files have no translation, including search, checkout, account and list matching.
- **Evidence:** Counted 24 Dec; `src/lib/i18n/dictionaries.ts`
- **Business impact:** Switching language leaves most of the page in English.
- **Solution:** Translate the path from product to confirmation first.
- **Acceptance criteria:** No English remains on that path.
- **Dependencies:** GAP-079
- **Related IDs:** Proposed WS-023

### GAP-081

**Keyboard and screen-reader use** · PARTIAL · P2 · fix before: later

- **Problem:** Pop-ups have no dialog role or focus control, only search closes with Escape, there is no skip link, the price slider ignores the keyboard, and cart +/− have no labels.
- **Evidence:** Read: `src/components/cart/cart-drawer.tsx`, `src/components/store/quick-view.tsx`, `src/components/store/catalog-filters.tsx:141-143`
- **Business impact:** Some people cannot shop.
- **Solution:** Use one accessible pop-up and label controls.
- **Acceptance criteria:** A full order can be placed by keyboard.
- **Dependencies:** None
- **Related IDs:** T26, proposed WS-020

### GAP-082

**Quick add on phones** · PARTIAL · P2 · fix before: later

- **Problem:** The buttons are invisible until hover but still take up space on the photo, so a tap there may add an item.
- **Evidence:** Read: `src/components/store/product-card.tsx:84,94`. Not tried on a phone
- **Business impact:** Hidden function or accidental adds.
- **Solution:** Show them on touch screens.
- **Acceptance criteria:** On a phone each button is visible or absent.
- **Dependencies:** GAP-004
- **Related IDs:** New

### GAP-083

**Colour contrast** · PARTIAL · P2 · fix before: later

- **Problem:** Accent on the page colour is 2.62:1, gold 1.86:1 and mint 2.43:1. Normal text needs 4.5:1.
- **Evidence:** Calculated 24 Dec from `src/app/globals.css:5-15`; uses not all checked
- **Business impact:** Hard to read.
- **Solution:** Darken these colours for text.
- **Acceptance criteria:** Text passes an automated contrast check.
- **Dependencies:** None
- **Related IDs:** New

### GAP-084

**Product images** · PARTIAL · P2 · fix before: later

- **Problem:** Loaded as CSS backgrounds in 11 files.
- **Evidence:** Counted 24 Dec
- **Business impact:** Slow phones, no image search or description.
- **Solution:** Use the framework's image component.
- **Acceptance criteria:** Photos have descriptions and phone sizes.
- **Dependencies:** Real photos
- **Related IDs:** T25, IMP-01, AUD-14

### GAP-085

**Search listing data** · PARTIAL · P2 · fix before: later

- **Problem:** Every product is described as in stock. The sitemap leaves out information pages.
- **Evidence:** Read: `src/app/products/[slug]/page.tsx:75`; `src/app/sitemap.ts`
- **Business impact:** Wrong search results.
- **Solution:** Use real stock; add pages.
- **Acceptance criteria:** A sold-out product says so.
- **Dependencies:** GAP-078
- **Related IDs:** Proposed WS-022

### GAP-086

**Page caching** · PARTIAL · P3 · fix before: later

- **Problem:** Every page is built on each visit.
- **Evidence:** Live 24 Dec: `no-store`. Read: root layout reads cookies
- **Business impact:** Slower pages and higher cost.
- **Solution:** Decide once there is traffic data.
- **Acceptance criteria:** Decision recorded.
- **Dependencies:** GAP-071
- **Related IDs:** T24

### GAP-087

**Phones, tablets and other browsers** · UNVERIFIED · P2 · fix before: cash opening

- **Problem:** Only a few pages were checked at phone width, all in Chrome. Admin tables and signed-in pages were not. A wider sweep failed to start.
- **Evidence:** `tests/e2e/preview.spec.ts`, `play.spec.ts`
- **Business impact:** Unknown layout faults.
- **Solution:** Check main pages at 360 and 768 in Chrome, Safari and Firefox.
- **Acceptance criteria:** No sideways scrolling, and checkout works in each.
- **Dependencies:** GAP-021
- **Related IDs:** New
