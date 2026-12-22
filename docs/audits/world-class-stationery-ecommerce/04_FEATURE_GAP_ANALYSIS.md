# 04 — Feature Gap Analysis

This report compares what WriteSpace has with what the best stores do, and says why each gap matters.

- `F..` / `M..` = our features and missing features, with source files, in [02](02_EXISTING_FEATURE_INVENTORY.md)
- `T..` = defects with evidence, in [07](07_TECHNICAL_AUDIT.md)
- `R..` = the recommended fix, in [05](05_RECOMMENDED_FEATURES.md)
- Competitor pages and links are in [03](03_COMPETITOR_ANALYSIS.md)

**Gap types:** *Broken* (built but does not work), *Partial*, *Missing*, *Ahead* (we are level or better).

## Summary

**The main problem is not a lack of features.** WriteSpace has more built-in features than most small shops. The problem is that several of them do not finish the job: pack prices, promotions, filters, password reset and delivery dates all look complete and are not.

| Category | Position | Biggest gap |
|---|---|---|
| A Storefront and UX | Behind | Invented claims, weak mobile cards |
| B Product discovery | Behind | No link to page 2; filters give wrong results |
| C Product experience | Behind | Placeholder photos; flat variant list |
| D Shopping experience | Level, once fixed | Pack price and promotions |
| E Stationery-specific | **Ahead in concept** | Local-language lists; list hub |
| F Checkout and payments | Behind | Payment failures; address quality |
| G Customer accounts | Level | Password reset; self-service |
| H Marketing and retention | Partial | Newsletter, WhatsApp, guides |
| I Admin dashboard | Level | Product save risks; limits at scale |
| J Technical quality | Mixed | Monitoring, caching, limits |

---

## A. Storefront and UX

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Trust signals | Invented numbers and quotes (F03, F04) | Papier and Cult Pens show real review counts | Broken | Distrust is a main reason local shoppers avoid paying online ([SLIIT study](https://www.ft.lk/financial-services/Cash-still-king-SLIIT-Business-School-study-exposes-Sri-Lanka-s-digital-trust-gap/42-794668)) | R10 |
| Policies | 7-day and 14-day returns both stated (F10) | Papier, Papersmiths and The Journal Shop each state one return period | Broken | Causes disputes | R10 |
| Navigation | Five flat links; no account or school-list link (F06) | Papier, Journal Shop and Cult Pens have deep menus; Papersmiths shops by use | Partial | The best local feature is hidden in the footer | R18 |
| Mobile cards | Buttons invisible on touch, prices overlap (F09) | Product cards readable on phones | Broken | Phone shoppers cannot use quick add | R17 |
| Sticky buy bar | None (M29) | Papersmiths, Ohh Deer | Missing | Long pages hide the buy button | R17 |
| Seasonal page | A homepage rail that staff cannot edit (F02) | Ohh Deer back-to-school page | Partial | School terms drive demand | R15, R16 |
| Languages | Header, footer and cart only (F12) | Kapruka has a Sinhala switch | Partial, but **ahead** of Atlas pages checked | Parents may shop in Sinhala or Tamil | R23 |

## B. Product discovery

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Paging | First 24 products only (M01, T03) | The four Shopify stores page their results | Missing | Most of a real catalogue is unreachable | R03 |
| Filters | Good choices, wrong results (F17) | The Journal Shop shows counts across the full range | Broken | A wrong "no results" loses the sale | R03 |
| Subcategories | In the database, not shown (F07) | Atlas splits books by size and type | Partial | Exercise books alone need several groups | R18 |
| Search quality | Synonyms and typo handling (F15) | The Journal Shop and Papersmiths handled a misspelling | **Ahead** (three languages) | Keep and extend | R24 |
| Search overlay | Text only (F16) | Papersmiths and Journal Shop suggest products while typing | Partial | Shoppers recognise products by sight | R27 |
| Guided choice | None (M22, M24) | Journal Shop finder, Cult Pens guides | Missing | Ruling, GSM and nib terms confuse buyers | R36, R37 |

## C. Product experience

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Photos | Random stock photos fill gaps (F23, T12) | Real product photos on every page viewed | Broken | Shoppers may receive something different | R10 |
| Variants | One list for all options (F24) | Papier: format, then paper | Partial | Hard to pick "A4, square ruled, 120 pages" | R26 |
| Delivery date | Fixed text, always Colombo (F30) | Papier and Papersmiths give real dates with cut-offs | Broken | A false promise near a school deadline is costly | R20 |
| Refills | None (M32) | Cult Pens refill tab | Missing | Easy repeat sales | R33 |
| Reviews | Photos, votes, verified badge (F28) | Journal Shop and Cult Pens show ratings and reviews | **Level** | Add a review request after delivery | R22 |
| Specifications | GSM, size, ruling, sheets (F25) | Cult Pens specification table | **Level** | Good base for finder and filters | – |
| Video, Q&A, comparison | None (M02–M04) | Rare on the stores checked; Atlas has compare | Missing, low value | Weak return for low-price items | Not now |

## D. Shopping experience

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Pack price | Shown, not charged (F38, T04) | Cult Pens shows discounted sets | Broken | Overcharging is a complaint and legal risk | R02 |
| Promotions | Never load for shoppers (F35, T01) | Welcome offers on Papier, Papersmiths and Journal Shop | Broken | Campaigns fail silently | R01 |
| Cart detail | Letters instead of photos; silent errors (F34) | Papersmiths and Cult Pens carts are clear | Partial | Mistakes surface only at checkout | R27 |
| Cross-sell | Newest items (F37) | Journal Shop suggests related items | Partial | We already hold bought-together data (F21) | R27 |
| Free-shipping bar, reorder, wishlist | Built (F36, F39, F33) | Common | **Level** | – | – |

## E. Stationery-specific

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Lists by school and grade | Built (F40) | Atlas and Kapruka: by grade only | **Ahead** | The clearest advantage | R25 |
| Alternatives for missing items | Suggested in list matching (F41) | Atlas asks shoppers to zero the item | **Ahead** | Saves the whole basket | R25 |
| Local-language lists | Return nothing (T09) | None verified locally | Broken | Blocks the feature for many parents | R24 |
| Complete packs | Built, wrong price (F38) | Atlas, Kapruka | Broken | See R02 | R02 |
| Custom kits | None (M17) | Atlas quantities are editable | Missing | Families reuse last year's items | R42 |
| Several children | None (M19) | None seen | Missing | Many parents shop for more than one child | R43 |
| Teacher or school tools | None (M18) | Staples Canada (search evidence) | Missing | Schools bring whole classes | R44 |
| Personalised items | None (M10) | Papier | Missing | Name labels suit school items | R41 |
| Gift service | Wrap at checkout only (F49) | Papersmiths offers it on the product page | Partial | Shoppers see it too late | R34 |
| Bulk and office | Full quote flow (F42) | Cult Pens and Officestationery.lk take requests | **Ahead** | Needs visibility and repeat ordering | R18, R46 |

## F. Checkout and payments

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Main gateway | Stripe by default (F47) | Local stores use local providers | Broken for this market | Sri Lanka is not on [Stripe's list](https://stripe.com/global) | R09 |
| Declined card | Cancels the order (T05) | – | Broken | Charged with no order | R04 |
| Address | No district for online payment, loose phone check (F43) | – | Partial | Couriers need both | R19 |
| Delivery price | One flat fee (F45) | UK stores price by speed and basket | Partial | Remote or heavy orders lose money | R20 |
| Cash on delivery | Built with fee and cap (F46) | Local norm | **Level** | Needs order confirmation to cut refusals | R21 |
| Instalments | None (M28) | Atlas: Mintpay; Officestationery.lk: Koko | Missing | Helps with a full school list | R38 |

Competitor checkouts were not entered beyond the cart, so checkout quality is not compared.

## G. Customer accounts

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Password reset | Dead end (F53) | – | Broken | Locks people out | R08 |
| Order detail | Missing fees and courier link (F55) | – | Partial | Creates support calls | R28 |
| Cancel or return online | None (M13) | – | Missing | Staff handle each case by hand | R28 |
| Phone sign-in | None (M11) | – | Missing | Email is less natural for some shoppers | R40 |

Competitor account areas need sign-up and were not checked.

## H. Marketing and retention

| Topic | WriteSpace now | Best practice seen | Gap | Why it matters | Fix |
|---|---|---|---|---|---|
| Newsletter | Fake success (F05) | Used by most stores | Broken | Loses every subscriber; false 10% offer | R10 |
| WhatsApp updates | Preference only (F57, M12) | Officestationery.lk leads with WhatsApp | Missing | Local sellers already use it; fewer "where is it?" calls | R22 |
| Loyalty | Points built, off (F59) | Journal Club, Pen Pals | **Level** | Keep simple; no tiers yet | – |
| Gift cards | None (M06) | Papier, Papersmiths, Journal Shop | Missing | Good for teachers and birthdays | R35 |
| Guides | None (M24) | Cult Pens, Journal Shop | Missing | Search traffic and confidence | R37 |
| Occasion reminders | None (M25) | Ohh Deer | Missing, low value | Fits cards more than school supplies | Not now |
| Referral | None (M08) | Journal Club | Missing | Useful after trust is built | R50 |

## I. Admin dashboard

| Topic | WriteSpace now | Gap | Why it matters | Fix |
|---|---|---|---|---|
| Product editing | Save erases SEO text and overwrites stock (T11) | Broken | Silent damage on every edit | R07 |
| Collections | Cannot add products (T06) | Broken | Homepage cannot be managed | R15 |
| Orders and customers | Capped lists (T22) | Partial | Older records disappear from view | R32 |
| Reports | Refunds and part-refunds wrong (F76) | Partial | Wrong decisions, wrong tax figures | R32 |
| Stock alerts | Dashboard only (M21) | Missing | Out-of-stock found too late | R32 |
| Search insights, quotes, audit log, permissions | Built (F75, F73, F78, F77) | **Strong** | – | – |

Competitor admin systems are private and cannot be compared.

## J. Technical quality

Covered in full in [07](07_TECHNICAL_AUDIT.md). The items shoppers feel most:

| Topic | Gap | Fix |
|---|---|---|
| Error monitoring and analytics (T23) | Missing | R13 |
| Rate limits and headers (T16, T20) | Missing | R12 |
| Page caching and images (T24, T25) | Broken | R29 |
| Keyboard and screen-reader use (T26) | Partial | R30 |
| Site address and product data for search engines (T10, F32) | Broken | R11, R31 |

---

## Essential for Sri Lanka, or optional international style?

| Essential for Sri Lanka | Optional international style |
|---|---|
| Local payment gateway (R09) | Full design editor |
| Cash on delivery with confirmation (R21) | Gift finder quiz |
| District, city and +94 phone (R19) | Loyalty tiers |
| Delivery price and date by district (R20) | Subscription boxes |
| Sinhala and Tamil through checkout (R23) | Magazine and artist stories |
| School lists in all three languages (R24, R25) | Occasion reminders |
| WhatsApp updates and help (R22) | Video greetings on gift cards |
| Affordable packs at the right price (R02) | Product comparison |
| Office quotes and bulk (built; R46) | Live chat widget |
| Term-based campaigns (R16) | Events and workshops |
