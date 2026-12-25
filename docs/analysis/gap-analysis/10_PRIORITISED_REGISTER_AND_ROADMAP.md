# 10 — Prioritised Register and Roadmap

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

All 91 gaps, by priority. The IDs link to the full details.

| | Cash opening | Advertising | Online payment | Later | Total |
|---|---|---|---|---|---|
| P0 | 12 | 0 | 6 | 0 | 18 |
| P1 | 9 | 20 | 0 | 0 | 29 |
| P2 | 1 | 1 | 1 | 32 | 35 |
| P3 | 0 | 0 | 0 | 9 | 9 |

## P0

| ID | Feature | Status | Fix before | Depends on | Related |
|---|---|---|---|---|---|
| [GAP-005](03_CUSTOMER_STOREFRONT_GAPS.md#gap-005) | Contact form | BROKEN | Cash opening | GAP-063 | New |
| [GAP-018](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-018) | Online payment at checkout | PARTIAL | Cash opening | None | N15, WS-005 |
| [GAP-019](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-019) | Orders cash cannot cover | MISSING | Cash opening | GAP-018 | WS-005 |
| [GAP-020](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-020) | Fake cash-order protection | MISSING | Cash opening | None | N17, B12, WS-006 |
| [GAP-021](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-021) | Real cart and checkout | UNVERIFIED | Cash opening | GAP-053 | WS-009 proposed |
| [GAP-037](05_ADMIN_GAPS.md#gap-037) | Saving a product | BROKEN | Cash opening | None | T11, N13, WS-004 |
| [GAP-038](05_ADMIN_GAPS.md#gap-038) | CSV import | BROKEN | Cash opening | GAP-037 | T27, N13, WS-004 |
| [GAP-053](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-053) | Real Supabase | BLOCKED | Cash opening | Owner: Supabase project | WS-005 |
| [GAP-054](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-054) | Database set-up file | BROKEN | Cash opening | None | N11, N14, WS-005 |
| [GAP-063](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-063) | Real email delivery | BLOCKED | Cash opening | Owner: Resend and domain | WS-005 |
| [GAP-078](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-078) | Site address | BROKEN | Cash opening | Owner: final address | T10, WS-005 |
| [GAP-079](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-079) | Sinhala and Tamil wording | BLOCKED | Cash opening | Owner: reviewers | TASK-NEXT-010d, WS-005 |
| [GAP-023](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-023) | Declined and late payments | BROKEN | Online payment | GAP-024 | T05, N04, N07, B02 |
| [GAP-024](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-024) | Unpaid stock holds | BROKEN | Online payment | Hosting plan with frequent jobs | T07, BUG-02, AUD-05 |
| [GAP-025](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-025) | Payment messages | BROKEN | Online payment | None | T18, N05, AUD-05 |
| [GAP-026](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-026) | Online refunds | BROKEN | Online payment | None | T13, N01, N08, AUD-06 |
| [GAP-027](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-027) | Cancel and "Mark paid" on online orders | BROKEN | Online payment | GAP-026 | T14, N02, N03, AUD-06 |
| [GAP-029](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-029) | PayHere and Stripe | BLOCKED | Online payment | Merchant account; GAP-023, GAP-024, GAP-025, GAP-026 | R09, TASK-NEXT-001d |

## P1

| ID | Feature | Status | Fix before | Depends on | Related |
|---|---|---|---|---|---|
| [GAP-006](03_CUSTOMER_STOREFRONT_GAPS.md#gap-006) | Damage-report deadline | PARTIAL | Cash opening | Decision on the duplicate WS-003 | WS-003 |
| [GAP-007](03_CUSTOMER_STOREFRONT_GAPS.md#gap-007) | Policy page promises | PARTIAL | Cash opening | GAP-055 | New |
| [GAP-030](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-030) | Confirmation page | BROKEN | Cash opening | None | N09 |
| [GAP-031](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-031) | Order status changes | PARTIAL | Cash opening | None | New |
| [GAP-039](05_ADMIN_GAPS.md#gap-039) | Stock adjustment | PARTIAL | Cash opening | GAP-037 | WS-004 |
| [GAP-040](05_ADMIN_GAPS.md#gap-040) | Staff permissions on admin pages | BROKEN | Cash opening | None | T30, SEC-11, AUD-12 |
| [GAP-041](05_ADMIN_GAPS.md#gap-041) | New-order alert to staff | MISSING | Cash opening | GAP-063 | New |
| [GAP-064](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-064) | Email failure handling | BROKEN | Cash opening | None | New |
| [GAP-070](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-070) | Missing database keys | BROKEN | Cash opening | None | T21, SEC-13, AUD-12 |
| [GAP-001](03_CUSTOMER_STOREFRONT_GAPS.md#gap-001) | Catalogue paging | BROKEN | Advertising | None | T03, B11, proposed WS-013 |
| [GAP-002](03_CUSTOMER_STOREFRONT_GAPS.md#gap-002) | Price, stock, colour and spec filters; price sort | BROKEN | Advertising | GAP-001 | T03, proposed WS-013 |
| [GAP-004](03_CUSTOMER_STOREFRONT_GAPS.md#gap-004) | Quick add on product cards | BROKEN | Advertising | None | New |
| [GAP-008](03_CUSTOMER_STOREFRONT_GAPS.md#gap-008) | School list matching in Sinhala and Tamil | BROKEN | Advertising | Native-language review | T09, proposed WS-014 |
| [GAP-022](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-022) | Duplicate-order protection | MISSING | Advertising | None | New |
| [GAP-028](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-028) | Cash and invoice refunds | MISSING | Advertising | GAP-026 | N06, proposed WS-007 |
| [GAP-032](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-032) | Withdrawn items | BROKEN | Advertising | None | T17, BUG-08, AUD-08 |
| [GAP-042](05_ADMIN_GAPS.md#gap-042) | Admin lists | PARTIAL | Advertising | None | T22, N12, AUD-11 |
| [GAP-043](05_ADMIN_GAPS.md#gap-043) | Dashboard and reports | PARTIAL | Advertising | None | T22, T32, AUD-11 |
| [GAP-044](05_ADMIN_GAPS.md#gap-044) | Promotion admin | BROKEN | Advertising | GAP-056 | New |
| [GAP-055](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-055) | Offers for shoppers | BROKEN | Advertising | GAP-054 first: fixing this switches on the sample offers | T01, proposed WS-010 |
| [GAP-056](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-056) | Offer limits | BROKEN | Advertising | GAP-055 | T02, BUG-03, AUD-07 |
| [GAP-060](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-060) | Backup and restore | MISSING | Advertising | GAP-053 | T29, proposed WS-008 |
| [GAP-065](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-065) | Password reset | BROKEN | Advertising | GAP-063 | T08, BUG-04, AUD-09 |
| [GAP-066](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-066) | Redirect after sign-in | BROKEN | Advertising | None | T15, SEC-06, AUD-09 |
| [GAP-068](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-068) | Request limits | MISSING | Advertising | None | T16, SEC-07, AUD-10 |
| [GAP-069](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-069) | Security headers | MISSING | Advertising | None | T20, SEC-10, AUD-12 |
| [GAP-071](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-071) | Error alerts and visitor figures | MISSING | Advertising | Owner: provider | T23, proposed WS-008, WS-021 |
| [GAP-088](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-088) | Automatic checkout test | MISSING | Advertising | GAP-053 | T34, proposed WS-009 |
| [GAP-089](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-089) | Automatic checks on GitHub | PARTIAL | Advertising | GAP-088 | T34, AUD-14 |

## P2

| ID | Feature | Status | Fix before | Depends on | Related |
|---|---|---|---|---|---|
| [GAP-087](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-087) | Phones, tablets and other browsers | UNVERIFIED | Cash opening | GAP-021 | New |
| [GAP-090](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-090) | Database rule tests | MISSING | Advertising | GAP-053 | New |
| [GAP-074](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-074) | PayHere chargebacks | PARTIAL | Online payment | GAP-029 | BUG-14, AUD-14 |
| [GAP-003](03_CUSTOMER_STOREFRONT_GAPS.md#gap-003) | Category page filters | BROKEN | Later | GAP-002 | New |
| [GAP-009](03_CUSTOMER_STOREFRONT_GAPS.md#gap-009) | Sign-in link in header and phone menu | MISSING | Later | None | New |
| [GAP-010](03_CUSTOMER_STOREFRONT_GAPS.md#gap-010) | Customer order page | PARTIAL | Later | None | New |
| [GAP-011](03_CUSTOMER_STOREFRONT_GAPS.md#gap-011) | "My orders" for staff | BROKEN | Later | None | New |
| [GAP-012](03_CUSTOMER_STOREFRONT_GAPS.md#gap-012) | Change email or password, export data, delete account | MISSING | Later | GAP-065, GAP-061 | M33 |
| [GAP-033](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-033) | Quote to order | PARTIAL | Later | None | New |
| [GAP-034](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-034) | Promo code and cart messages | PARTIAL | Later | GAP-055 | New |
| [GAP-035](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-035) | District and variant on orders | PARTIAL | Later | None | T33, proposed WS-017 |
| [GAP-036](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-036) | Order numbers | PARTIAL | Later | None | New |
| [GAP-045](05_ADMIN_GAPS.md#gap-045) | Banner placements | BROKEN | Later | None | New |
| [GAP-046](05_ADMIN_GAPS.md#gap-046) | Offer and banner dates | BROKEN | Later | None | New |
| [GAP-047](05_ADMIN_GAPS.md#gap-047) | Adding products to collections | MISSING | Later | None | T06, proposed WS-015 |
| [GAP-048](05_ADMIN_GAPS.md#gap-048) | Order search | BROKEN | Later | None | T31, SEC-12, AUD-11 |
| [GAP-049](05_ADMIN_GAPS.md#gap-049) | Silent admin failures | PARTIAL | Later | None | New |
| [GAP-050](05_ADMIN_GAPS.md#gap-050) | Saving packs and book lists | PARTIAL | Later | None | New |
| [GAP-051](05_ADMIN_GAPS.md#gap-051) | Pack-price note in admin | UNVERIFIED | Later | Decision on the duplicate WS-003 | WS-003 |
| [GAP-057](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-057) | Combined offers | BROKEN | Later | GAP-055 | N10, proposed WS-010 |
| [GAP-058](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-058) | Pack pricing | PARTIAL | Later | Owner decision | T04, proposed WS-011 |
| [GAP-059](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-059) | Loyalty points | PARTIAL | Later | None | T28, BUG-13, AUD-08 |
| [GAP-061](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-061) | Deleting users and variants | BROKEN | Later | None | New |
| [GAP-062](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-062) | Direct staff writes | PARTIAL | Later | GAP-053 | New |
| [GAP-067](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-067) | Sign-up messages | PARTIAL | Later | GAP-063 | New |
| [GAP-072](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-072) | Product image upload | PARTIAL | Later | None | T19, SEC-09, AUD-12 |
| [GAP-073](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-073) | Product export | PARTIAL | Later | None | New |
| [GAP-075](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-075) | Google sign-in | UNVERIFIED | Later | Owner: Google keys | TASK list |
| [GAP-076](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-076) | Package security | UNVERIFIED | Later | None | New |
| [GAP-080](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-080) | Translation coverage | PARTIAL | Later | GAP-079 | Proposed WS-023 |
| [GAP-081](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-081) | Keyboard and screen-reader use | PARTIAL | Later | None | T26, proposed WS-020 |
| [GAP-082](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-082) | Quick add on phones | PARTIAL | Later | GAP-004 | New |
| [GAP-083](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-083) | Colour contrast | PARTIAL | Later | None | New |
| [GAP-084](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-084) | Product images | PARTIAL | Later | Real photos | T25, IMP-01, AUD-14 |
| [GAP-085](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-085) | Search listing data | PARTIAL | Later | GAP-078 | Proposed WS-022 |

## P3

| ID | Feature | Status | Fix before | Depends on | Related |
|---|---|---|---|---|---|
| [GAP-013](03_CUSTOMER_STOREFRONT_GAPS.md#gap-013) | Customer cancel and return requests | MISSING | Later | Owner | M13 |
| [GAP-014](03_CUSTOMER_STOREFRONT_GAPS.md#gap-014) | Reorder | PARTIAL | Later | None | New |
| [GAP-015](03_CUSTOMER_STOREFRONT_GAPS.md#gap-015) | Wishlist | PARTIAL | Later | None | New |
| [GAP-016](03_CUSTOMER_STOREFRONT_GAPS.md#gap-016) | Newsletter | BLOCKED | Later | Owner decision | AUD-13, BUG-11 |
| [GAP-017](03_CUSTOMER_STOREFRONT_GAPS.md#gap-017) | Unknown categories and sub-categories | PARTIAL | Later | None | New |
| [GAP-052](05_ADMIN_GAPS.md#gap-052) | Low-stock alerts | MISSING | Later | GAP-063 | M21 |
| [GAP-077](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-077) | Job secret and email preview | PARTIAL | Later | None | T36, SEC-14 |
| [GAP-086](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-086) | Page caching | PARTIAL | Later | GAP-071 | T24 |
| [GAP-091](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-091) | Project documents | PARTIAL | Later | Owner approval | T35 |

## Suggested order

A proposal for review, not started work. It keeps the order of the [22 December decision](../../audits/world-class-stationery-ecommerce/10_FINAL_IMPLEMENTATION_DECISION.md) and adds the new gaps.

### Stage A: before cash opening

1. Settle the duplicate WS-003 and work from GitHub `main` ([GAP-006](03_CUSTOMER_STOREFRONT_GAPS.md#gap-006), [GAP-051](05_ADMIN_GAPS.md#gap-051)).
2. WS-004, safe product and stock saving: [GAP-037](05_ADMIN_GAPS.md#gap-037), [GAP-038](05_ADMIN_GAPS.md#gap-038), [GAP-039](05_ADMIN_GAPS.md#gap-039).
3. WS-005, set-up and cash-only: [GAP-018](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-018), [GAP-019](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-019), [GAP-054](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-054), [GAP-078](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-078), [GAP-079](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-079), [GAP-070](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-070).
4. WS-006, fake-order protection: [GAP-020](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-020).
5. New task, messages that tell the truth: [GAP-005](03_CUSTOMER_STOREFRONT_GAPS.md#gap-005), [GAP-064](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-064), [GAP-041](05_ADMIN_GAPS.md#gap-041), [GAP-030](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-030), [GAP-007](03_CUSTOMER_STOREFRONT_GAPS.md#gap-007).
6. New task, staff access and safe status changes: [GAP-040](05_ADMIN_GAPS.md#gap-040), [GAP-031](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-031).
7. Prove it on a real database and inbox: [GAP-053](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-053), [GAP-063](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-063), [GAP-021](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-021), [GAP-087](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-087).

### Stage B: before advertising

8. Refunds and cancelling: [GAP-026](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-026), [GAP-027](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-027), [GAP-028](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-028).
9. Sign-in, limits and headers: [GAP-065](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-065), [GAP-066](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-066), [GAP-068](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-068), [GAP-069](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-069).
10. Alerts, backup and automatic tests: [GAP-071](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-071), [GAP-060](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-060), [GAP-088](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-088), [GAP-089](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-089), [GAP-090](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-090).
11. Cart safety: [GAP-032](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-032), [GAP-022](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-022), [GAP-004](03_CUSTOMER_STOREFRONT_GAPS.md#gap-004).
12. Offers, after [GAP-054](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-054): [GAP-055](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-055), [GAP-056](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-056), [GAP-044](05_ADMIN_GAPS.md#gap-044).
13. Browsing, lists and figures: [GAP-001](03_CUSTOMER_STOREFRONT_GAPS.md#gap-001), [GAP-002](03_CUSTOMER_STOREFRONT_GAPS.md#gap-002), [GAP-008](03_CUSTOMER_STOREFRONT_GAPS.md#gap-008), [GAP-042](05_ADMIN_GAPS.md#gap-042), [GAP-043](05_ADMIN_GAPS.md#gap-043).

### Stage C: before online payment

14. [GAP-024](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-024), [GAP-025](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-025), [GAP-023](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-023), [GAP-074](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-074), then prove PayHere: [GAP-029](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-029).

### Stage D: later

15. The remaining P2 and P3 gaps.
