# 02 — Feature Inventory

Every feature group and its status. COMPLETE needs both a clean code reading and a passing test of the behaviour. UNVERIFIED means the code reads as sound but was not proven on a real database this session.

| Status | Features |
|---|---|
| COMPLETE | 2 |
| PARTIAL | 24 |
| UI ONLY | 2 |
| BROKEN | 14 |
| MISSING | 6 |
| UNVERIFIED | 14 |
| BLOCKED | 3 |
| **Total** | **65** |

## Customer

| Feature | Status | How checked | Gaps |
|---|---|---|---|
| Home page | PARTIAL | Browser, demo | [GAP-047](05_ADMIN_GAPS.md#gap-047), [GAP-045](05_ADMIN_GAPS.md#gap-045) |
| Product lists and category pages | BROKEN | Browser, demo (small lists) | [GAP-001](03_CUSTOMER_STOREFRONT_GAPS.md#gap-001), [GAP-002](03_CUSTOMER_STOREFRONT_GAPS.md#gap-002), [GAP-003](03_CUSTOMER_STOREFRONT_GAPS.md#gap-003), [GAP-017](03_CUSTOMER_STOREFRONT_GAPS.md#gap-017) |
| Search with suggestions and synonyms | PARTIAL | Unit; page opened in demo | [GAP-080](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-080), [GAP-081](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-081) |
| Product page and stock alerts | PARTIAL | Browser, demo; alerts unit only | [GAP-085](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-085), [GAP-064](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-064) |
| Quick add and quick view | BROKEN | Read | [GAP-004](03_CUSTOMER_STOREFRONT_GAPS.md#gap-004), [GAP-082](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-082) |
| Packs | PARTIAL | Browser, demo; price rule unit | [GAP-058](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-058) |
| Frequently bought together | UNVERIFIED | Unit | — |
| Recently viewed | COMPLETE | Unit; code read | — |
| 3D play page | COMPLETE | Browser, demo, incl. phone and reduced motion | — |
| School list matching | BROKEN | Unit; run 24 Dec | [GAP-008](03_CUSTOMER_STOREFRONT_GAPS.md#gap-008), [GAP-068](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-068) |
| Saved school lists | UNVERIFIED | Unit; local database in Nov | — |
| Reviews with photos and votes | UNVERIFIED | Unit; local database in Nov | — |
| Wishlist | PARTIAL | Read | [GAP-015](03_CUSTOMER_STOREFRONT_GAPS.md#gap-015) |
| Quote request and acceptance | PARTIAL | Unit | [GAP-033](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-033) |
| Promotions page and offers | BROKEN | Audit run; run 24 Dec | [GAP-055](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-055), [GAP-056](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-056) |
| Contact form | BROKEN | Read | [GAP-005](03_CUSTOMER_STOREFRONT_GAPS.md#gap-005) |
| Policy and information pages | PARTIAL | Browser, demo; unit | [GAP-006](03_CUSTOMER_STOREFRONT_GAPS.md#gap-006), [GAP-007](03_CUSTOMER_STOREFRONT_GAPS.md#gap-007) |
| Newsletter | BLOCKED | Read | [GAP-016](03_CUSTOMER_STOREFRONT_GAPS.md#gap-016) |
| Language switch | BLOCKED | Unit | [GAP-079](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-079), [GAP-080](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-080) |

## Orders

| Feature | Status | How checked | Gaps |
|---|---|---|---|
| Cart | UNVERIFIED | Unit; local database in Nov | [GAP-021](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-021), [GAP-034](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-034), [GAP-032](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-032) |
| Cash on delivery | PARTIAL | Unit; audit run; local browser in Nov | [GAP-020](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-020), [GAP-019](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-019), [GAP-021](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-021) |
| Delivery options and pickup | UNVERIFIED | Unit | [GAP-021](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-021), [GAP-035](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-035) |
| Gift wrap | UNVERIFIED | Unit | [GAP-021](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-021) |
| Online payment | BROKEN | Unit; audit run with stand-in gateway | [GAP-018](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-018), [GAP-023](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-023), [GAP-024](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-024), [GAP-025](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-025), [GAP-029](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-029) |
| Confirmation page | BROKEN | Read | [GAP-030](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-030) |
| Order tracking | UNVERIFIED | Unit | [GAP-068](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-068) |
| Order emails | BLOCKED | Read | [GAP-063](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-063), [GAP-064](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-064) |
| Loyalty points | PARTIAL | Unit; audit run | [GAP-059](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-059) |
| Abandoned-cart reminders | PARTIAL | Unit | [GAP-064](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-064) |
| Customer cancel and return requests | MISSING | Read | [GAP-013](03_CUSTOMER_STOREFRONT_GAPS.md#gap-013) |

## Account

| Feature | Status | How checked | Gaps |
|---|---|---|---|
| Sign-up and sign-in | PARTIAL | Unit (parts) | [GAP-067](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-067), [GAP-066](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-066) |
| Google sign-in | UNVERIFIED | Unit | [GAP-075](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-075) |
| Password reset | BROKEN | Read | [GAP-065](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-065) |
| Order history | PARTIAL | Read | [GAP-010](03_CUSTOMER_STOREFRONT_GAPS.md#gap-010), [GAP-011](03_CUSTOMER_STOREFRONT_GAPS.md#gap-011), [GAP-014](03_CUSTOMER_STOREFRONT_GAPS.md#gap-014) |
| Address book and preferences | UNVERIFIED | Unit | — |
| Guest order claiming | UNVERIFIED | Unit; local database in Nov | — |
| Data export and deletion | MISSING | Read | [GAP-012](03_CUSTOMER_STOREFRONT_GAPS.md#gap-012), [GAP-061](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-061) |

## Admin

| Feature | Status | How checked | Gaps |
|---|---|---|---|
| Dashboard and reports | PARTIAL | Unit (reports) | [GAP-043](05_ADMIN_GAPS.md#gap-043) |
| Products | BROKEN | Read | [GAP-037](05_ADMIN_GAPS.md#gap-037), [GAP-049](05_ADMIN_GAPS.md#gap-049), [GAP-072](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-072) |
| CSV import and export | BROKEN | Unit (parts) | [GAP-038](05_ADMIN_GAPS.md#gap-038), [GAP-073](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-073) |
| Stock | PARTIAL | Read | [GAP-039](05_ADMIN_GAPS.md#gap-039), [GAP-052](05_ADMIN_GAPS.md#gap-052) |
| Categories | UNVERIFIED | Read | — |
| Collections | UI ONLY | Read | [GAP-047](05_ADMIN_GAPS.md#gap-047) |
| Packs | PARTIAL | Unit | [GAP-050](05_ADMIN_GAPS.md#gap-050), [GAP-051](05_ADMIN_GAPS.md#gap-051) |
| Orders and status | PARTIAL | Unit; audit run | [GAP-031](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-031), [GAP-027](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-027), [GAP-042](05_ADMIN_GAPS.md#gap-042), [GAP-048](05_ADMIN_GAPS.md#gap-048), [GAP-041](05_ADMIN_GAPS.md#gap-041) |
| Refunds | BROKEN | Unit (gateway parts); audit run | [GAP-026](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-026), [GAP-028](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-028) |
| Invoices | PARTIAL | Read | [GAP-040](05_ADMIN_GAPS.md#gap-040) |
| Quotes | PARTIAL | Unit | [GAP-033](04_CART_CHECKOUT_PAYMENT_ORDER_GAPS.md#gap-033) |
| Customers and blocking | PARTIAL | Unit; local database in Nov | [GAP-040](05_ADMIN_GAPS.md#gap-040), [GAP-049](05_ADMIN_GAPS.md#gap-049) |
| Promotions | BROKEN | Run 24 Dec | [GAP-044](05_ADMIN_GAPS.md#gap-044), [GAP-046](05_ADMIN_GAPS.md#gap-046) |
| Banners | PARTIAL | Run 24 Dec | [GAP-045](05_ADMIN_GAPS.md#gap-045), [GAP-046](05_ADMIN_GAPS.md#gap-046) |
| "Category" banner placement | UI ONLY | Read | [GAP-045](05_ADMIN_GAPS.md#gap-045) |
| Review moderation | UNVERIFIED | Unit; local database in Nov | — |
| Book lists | PARTIAL | Unit; local browser in Nov | [GAP-050](05_ADMIN_GAPS.md#gap-050) |
| Search insights and synonyms | UNVERIFIED | Unit | — |
| Shop settings | PARTIAL | Unit (validation) | [GAP-054](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-054) |
| Staff and permissions | PARTIAL | Unit; local database in Nov | [GAP-040](05_ADMIN_GAPS.md#gap-040) |
| Activity log | UNVERIFIED | Read | — |

## Platform

| Feature | Status | How checked | Gaps |
|---|---|---|---|
| Database set-up | BROKEN | Checked 24 Dec; audit run | [GAP-054](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-054), [GAP-053](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-053) |
| Backup and restore | MISSING | Read | [GAP-060](06_DATABASE_AND_BUSINESS_LOGIC_GAPS.md#gap-060) |
| Request limits | MISSING | Read | [GAP-068](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-068) |
| Security headers | MISSING | Live 24 Dec | [GAP-069](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-069) |
| Error alerts and analytics | MISSING | Read | [GAP-071](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-071) |
| Search-engine set-up | BROKEN | Live 24 Dec | [GAP-078](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-078), [GAP-085](08_RESPONSIVE_ACCESSIBILITY_SEO_LANGUAGE_GAPS.md#gap-085) |
| Automatic tests | PARTIAL | Run 24 Dec | [GAP-088](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-088), [GAP-089](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-089), [GAP-090](09_TEST_COVERAGE_AND_UNVERIFIED.md#gap-090) |
