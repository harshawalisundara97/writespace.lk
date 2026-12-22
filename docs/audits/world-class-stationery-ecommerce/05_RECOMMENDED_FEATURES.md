# 05 — Recommended Features

**50 recommendations**, scored and ordered. Nothing here has been built or started.

- Evidence for each problem: `F/M` in [02](02_EXISTING_FEATURE_INVENTORY.md), `T` in [07](07_TECHNICAL_AUDIT.md)
- Order and dependencies: [08](08_IMPLEMENTATION_ROADMAP.md)
- Competitor links: [03](03_COMPETITOR_ANALYSIS.md)

**How scores were set.** Customer and business value are judgements based on the evidence in these reports, not measured sales data. Priority weighs value, risk of harm, and how many other items depend on it. Complexity compares items with each other (L, M, H); it is not a time estimate.

## Top 10

| # | Recommendation | Why it comes first |
|---|---|---|
| 1 | R02 Charge the pack price shown | Customers would be overcharged |
| 2 | R04 Fix failed and late payments | Customers can be charged for a cancelled order |
| 3 | R01 Make promotions work | Every code and offer fails today |
| 4 | R03 Page and filter the full catalogue | Most products cannot be reached |
| 5 | R05 Correct stock and refunds | Stock locks up; money can be over-refunded |
| 6 | R09 Prove PayHere end to end | The current default gateway does not list Sri Lanka |
| 7 | R10 Tell the truth on the storefront | Invented claims and photos damage trust |
| 8 | R07 Stop admin saves damaging data | Each edit wipes SEO text and can corrupt stock |
| 9 | R13 See errors and sales | Failures are invisible today |
| 10 | R25 with R24 School list hub in three languages | The strongest advantage in this market |

---

## Scoring table

### Phase 1 — Critical fixes

| ID | Feature | Existing Status | Competitor Reference | Customer Value | Business Value | Priority | Complexity | Recommendation |
|---|---|---|---|---|---|---|---|---|
| R01 | Working promotions and limits | Partial | Papersmiths welcome code | H | H | Critical | L | Load promotions on the server; record each use; block when the limit is reached |
| R02 | Correct pack pricing | Partial | Cult Pens sets | H | H | Critical | M | Charge the pack price as one cart group; split the saving across items for refunds |
| R03 | Full-catalogue paging and filters | Partial | Journal Shop, Cult Pens | H | H | Critical | M | Filter, sort and count in the database; add numbered pages |
| R04 | Safe payment results | Partial | None (internal defect) | H | H | Critical | M | Keep the order open after a decline; alert staff to late payments; retry failed events; check amounts |
| R05 | Correct stock and refunds | Partial | None (internal defect) | M | H | Critical | M | Release expired holds on a schedule; return stock on cancel; cap refunds at what is left; stop points being spent twice |
| R06 | Block unpublished items | Partial | None (internal defect) | M | H | High | L | Check product and variant status when adding and at checkout |
| R07 | Safe product editing | Partial | None (internal defect) | L | H | Critical | M | Save only changed fields; change stock through the ledger; treat blank CSV cells as "no change" |
| R08 | Working password reset and safe sign-in | Partial | None (internal defect) | H | M | High | L | Add a "set new password" page; reuse the existing safe-redirect check |
| R09 | PayHere as main gateway | Partial | Officestationery.lk, Atlas use local providers | H | H | Critical | M | Code exists but is unproven: run sandbox pay, fail, cancel and refund tests, then make it the default |
| R10 | Truthful storefront | Partial | Papier, Cult Pens real review counts | H | H | Critical | L | Remove invented numbers and quotes; neutral "photo coming soon" tile; one returns policy; hide the test-card hint; hide or complete the newsletter |
| R11 | Launch configuration | Partial | None (internal defect) | L | H | High | L | Set the real site address; keep the demo out of search engines |
| R12 | Abuse and security protection | Missing | Not visible from outside | M | H | High | M | Rate limits on public actions; security headers; strict image upload checks |
| R13 | Monitoring, analytics and backups | Missing | Not comparable | M | H | Critical | M | Error alerts, sales funnel events, a tested restore guide |
| R14 | Data protection readiness | Missing | Not assessed | M | H | High | M | Privacy notice, consent records, retention rules, request process |

### Phase 2 — Essential ecommerce improvements

| ID | Feature | Existing Status | Competitor Reference | Customer Value | Business Value | Priority | Complexity | Recommendation |
|---|---|---|---|---|---|---|---|---|
| R15 | Collection management and pages | Partial | Papersmiths | M | H | High | L | Add products to collections in admin; give each a page |
| R16 | Back-to-school landing page | Partial | Ohh Deer | H | H | High | L | One page for lists, packs, best-sellers and order cut-off dates per term |
| R17 | Mobile shopping fixes | Partial | Papersmiths, Ohh Deer | H | H | High | L | Always-visible quick add; wrap prices; sticky buy bar |
| R18 | Better navigation | Partial | Papier, Cult Pens, Atlas | H | H | High | M | Add School Lists, Account, Track order and Office quotes; show subcategories |
| R19 | Sri Lankan address and phone | Partial | None checked | H | H | High | M | Province, district and city picker; +94 check; landmark field; saved in the address book |
| R20 | Delivery price and date by district | Partial | Papier, Papersmiths dates | H | H | High | M | Rates by district and weight; dates that respect cut-off, weekends and holidays |
| R21 | Cash-on-delivery confirmation | Partial | Local norm | M | H | High | M | Confirm by call, SMS or WhatsApp before packing; limit repeat refusals |
| R22 | WhatsApp order updates and help | Partial | Officestationery.lk | H | H | High | M | Confirmed, shipped and delivered messages with consent; review request; "ask about this item" link |
| R23 | Sinhala and Tamil through checkout | Partial | Kapruka language switch | H | H | High | H | Native review first, then lists, product page, checkout and emails |
| R24 | School lists in Sinhala, Tamil and Singlish | Partial | None verified | H | H | High | M | Accept all scripts; use the existing synonym table for matching |
| R25 | School list hub | Partial | Atlas, Kapruka, Walmart | H | H | High | M | A page per school and grade; start from standard grade lists; cheaper or in-stock swaps; share by WhatsApp |
| R26 | Clear variant choice | Partial | Papier | H | M | High | M | Separate size, ruling, pages and colour; photo per variant; store the chosen variant name on the order |
| R27 | Clearer cart and search box | Partial | Papersmiths, Journal Shop | M | M | Medium | L | Real thumbnails; plain error messages; related items instead of newest |
| R28 | Order self-service | Partial | Not verified | H | M | Medium | M | Full order breakdown and courier link; cancel before packing; request a return |
| R29 | Faster pages and real images | Partial | Not measured | H | M | High | M | Cache shared pages; resize images; add alt text |
| R30 | Accessibility fixes | Partial | Not assessed | M | M | Medium | M | Proper dialogs, keyboard price inputs, button labels, skip link |
| R31 | Rich search results | Partial | Papier | M | M | Medium | L | Real stock, image, delivery, returns and breadcrumb data; social share image |
| R32 | Admin that scales | Partial | Not comparable | L | H | High | M | Paged lists with search; correct reports in local time; low-stock email |

### Phase 3 — Advanced shopping experience

| ID | Feature | Existing Status | Competitor Reference | Customer Value | Business Value | Priority | Complexity | Recommendation |
|---|---|---|---|---|---|---|---|---|
| R33 | Refills and matching items | Missing | Cult Pens | M | H | Medium | L | Staff link refills, leads and covers; show on the product page and past orders |
| R34 | Gift service | Partial | Papersmiths, Papier | M | M | Medium | L | Offer wrap and note on the product page; gift page by price and person |
| R35 | E-gift cards | Missing | Papier, Journal Shop | M | M | Medium | H | Fixed LKR amounts; send by email or WhatsApp; needs a balance ledger |
| R36 | Product finder | Missing | Journal Shop, Cult Pens | M | M | Medium | M | Four questions that end in a filtered list; start with notebooks |
| R37 | Buying guides | Missing | Cult Pens | M | M | Medium | L | Ten short guides, such as ruling types and pencil grades, in three languages |
| R38 | Buy now, pay later | Missing | Atlas (Mintpay), Officestationery.lk (Koko) | M | M | Medium | M | Add one provider for large baskets only. Just 3% of shoppers chose instalments in the 2025 report cited under R21 |
| R39 | Courier booking | Missing | Officestationery.lk names its couriers | M | H | Medium | M | Start with Koombiyo, which offers an [API to merchants](https://wordpress.org/plugins/koombiyo-delivery/); create waybills and pull status |
| R40 | Phone sign-in | Missing | Not verified | M | M | Medium | M | One-time code to a +94 number; link to the existing account |

### Phase 4 — Differentiating features

| ID | Feature | Existing Status | Competitor Reference | Customer Value | Business Value | Priority | Complexity | Recommendation |
|---|---|---|---|---|---|---|---|---|
| R41 | Name labels and personalised books | Missing | Papier | H | H | Medium | M | Start with printed labels: name, grade, subject; simple preview |
| R42 | Build-your-own kit | Missing | Atlas editable lists | H | M | Medium | M | Start from a pack, swap or remove items, keep a tiered saving |
| R43 | My School Bucket | Missing | None seen | H | H | Medium | M | Save each child's school and grade; one basket, packed per child |
| R44 | School and teacher portal | Missing | Staples Canada (search evidence) | H | H | Medium | H | Teachers submit lists; staff approve; school sees totals |
| R45 | List photo upload | Missing | None verified | H | M | Medium | H | Read a photo or PDF, then use the same matching and review screen |
| R46 | Business accounts | Partial | Cult Pens purchase orders | M | H | Medium | M | Repeat a past quote; saved lists per branch; approver and credit terms |
| R47 | Stationery allowance vouchers | Missing | Not verified | H | H | Medium | H | Ask the Ministry whether online sellers can become approved merchants |

### Phase 5 — Long-term platform capabilities

| ID | Feature | Existing Status | Competitor Reference | Customer Value | Business Value | Priority | Complexity | Recommendation |
|---|---|---|---|---|---|---|---|---|
| R48 | Replenishment reminders | Missing | None verified | M | M | Low | M | Reminders first; automatic orders only if customers ask |
| R49 | Demand forecasting | Missing | Not visible from outside | L | H | Low | H | Use school-list views and last season's sales once a year of data exists |
| R50 | Referral credit | Missing | Journal Shop | M | M | Low | M | Reward only after a delivered order; owner decision pending (CUST-09) |

**Priority count:** 9 Critical · 19 High · 19 Medium · 3 Low.

---

## Detail for the most important items

### R02 — Correct pack pricing
- **Customer benefit:** pays exactly the advertised price.
- **Business benefit:** packs become the simplest way to raise order value at term start.
- **Behaviour:** adding a pack creates one group in the cart, "Grade 1–3 Starter Pack — LKR 4,590". Items can be opened but not repriced. Removing an item breaks the pack and restores normal prices, with a clear message.
- **Take care:** the saving must be stored per item, so a partial refund is correct. Allow two variants of one product in a pack.
- **Until fixed:** hide pack prices, or set them equal to the item total.

### R04 — Safe payment results
- **Behaviour:** after a decline, the shopper sees "Card declined, try another way" and keeps the same order until the hold expires. If money arrives after cancellation, staff get an alert and a one-click refund.
- **Take care:** test this with decline-then-success on both gateways.

### R03 — Full-catalogue paging and filters
- **Behaviour:** "Showing 1–24 of 361", numbered pages, filters that count the whole catalogue, and a link that can be shared. Offer a "clear filters" button when nothing matches.
- **Why numbered pages:** they work without scripts, suit slow connections, and search engines can follow them.

### R09 — PayHere as main gateway
- **Why:** [PayHere](https://www.payhere.lk/) states it is Central Bank approved and used by more than 5,000 local businesses. Code already exists (F48).
- **Needs from the owner:** a merchant account and Business App keys.

### R19 and R20 — Address and delivery
- **Behaviour:** choose district, then city. The product page asks once for a district and then shows, for example, "Kandy: Thu 7 – Fri 8 Jan, LKR 450". The figure here is only an example.
- **Business benefit:** heavy paper orders to distant districts stop losing money.
- **Take care:** get real courier rate cards first. None were published in the sources we found.

### R21 — Cash-on-delivery confirmation
- **Why:** a [2025 industry report](https://www.dailymirror.lk/breaking-news/Sri-Lankan-online-shoppers-stick-to-cash-on-delivery-amid-digital-payment-hesitation/108-307888) put cash on delivery at 52% of online shoppers' preference, cards at 35% and instalments at 3%. Refused parcels cost money both ways.
- **Behaviour:** the order waits in "To confirm". One tap by the customer confirms it. Unconfirmed orders are called once, then cancelled and restocked.

### R25 with R24 — School list hub
- **Customer benefit:** the whole list in a few minutes, in the parent's own language.
- **Business benefit:** large baskets, repeated each year, that a grade-only list cannot match.
- **Behaviour:** full design in [06](06_STATIONERY_SPECIFIC_OPPORTUNITIES.md).

---

## Considered and not recommended now

| Idea | Why not |
|---|---|
| Full online design editor | High cost; name labels (R41) test demand first |
| Product video, Q&A and comparison | Little value for low-price school items |
| Live chat widget | WhatsApp covers it with less staffing |
| Loyalty tiers | Basic points exist but are not switched on yet |
| Monthly surprise box | No verified local demand |
| Occasion reminders | Suits greeting cards more than school supplies |
| Save for later | The wishlist already does this job |
| International delivery | Local delivery must work first |
| More work on `/play` | No sales evidence yet; measure it after R13 |
| Discount pop-ups | They covered most of the phone screen on competitor sites |

## Where each missing feature is handled

| Missing feature | Decision |
|---|---|
| M01 Pagination | R03 |
| M02, M03, M04, M05, M23, M25 (video, Q&A, comparison, save for later, live chat, occasion reminders) | Not now, see above |
| M06, M07 Gift cards and store credit | R35 |
| M08 Referral | R50 |
| M09 Replenishment | R48 |
| M10 Personalisation | R41 |
| M11 Phone sign-in | R40 |
| M12 WhatsApp or SMS updates | R22 |
| M13 Cancel and return requests | R28 |
| M14, M15, M34 Analytics, monitoring, backups | R13 |
| M16 Rate limiting | R12 |
| M17 Build-your-own kit | R42 |
| M18 School and teacher portal | R44 |
| M19 Family profiles | R43 |
| M20 List photo upload | R45 |
| M21 Low-stock alerts | R32 |
| M22 Product finder | R36 |
| M24 Buying guides | R37 |
| M26 District and weight pricing | R20 |
| M27 Courier booking | R39 |
| M28 Buy now, pay later | R38 |
| M29 Sticky buy bar | R17 |
| M30 Calculators | Already planned as WS-002 |
| M31 Demand forecasting | R49 |
| M32 Refill links | R33 |
| M33 Data export and account deletion | R14 |
