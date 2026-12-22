# 01 — Executive Summary

**WriteSpace.lk — product and technical audit against leading stationery stores**
22 December 2026 · Research and documentation only; no application code was changed.

## The answer in short

**WriteSpace is feature-rich but not ready to sell.** It already has more built-in features than many small shops, including school lists, quotes and three-language search. But five critical faults would charge wrong prices, lose payments or hide products once real orders begin.

**Fix those first. Then win on school lists.** No Sri Lankan store we checked was seen offering lists by *school*, in the parent's *own language*, with a *replacement for every missing item*. WriteSpace is already most of the way there.

| Measure | Result |
|---|---|
| Existing features audited | **78** (36 full, 36 partial, 4 display-only, 2 unverified) |
| Missing features identified | **34** |
| Technical findings | **36** (5 critical, 14 high, 10 medium, 7 low) |
| Recommendations | **50** (9 critical, 19 high, 19 medium, 3 low) |

## Maturity: 2.5 out of 5

| Level | Meaning | |
|---|---|---|
| 1 | Prototype | |
| 2 | Features built, core paths unproven | ◄ **between 2 and 3** |
| 3 | Safe to trade | |
| 4 | Competitive with specialist stores | |
| 5 | World class | |

This is our judgement, based on the area ratings in [07](07_TECHNICAL_AUDIT.md). The live site is a demo without a database, so no real order has been seen working.

## Biggest strengths

1. **School lists by school and grade,** plus paste-a-list matching with alternatives.
2. **Business quotes** from request to PDF, acceptance and invoice.
3. **Search** that handles misspellings and starter Sinhala, Tamil and Singlish words.
4. **Local payment design:** cash on delivery with fee, cap and districts; PayHere code in place.
5. **Sound engineering base:** server-side pricing, locked-down data access, staff permissions, audit log and 43 unit test files.

## Biggest weaknesses

1. **Prices and offers do not work as shown.** Pack prices are not charged, and promotions never load for shoppers.
2. **Payment and stock faults.** A declined card cancels the order, a later payment is ignored, and unpaid holds are never released.
3. **Most of a real catalogue is unreachable.** Only the first 24 products show, and filters check only those.
4. **Trust problems.** Customer numbers and testimonials are invented, missing photos are filled with random ones, and two returns periods are stated.
5. **Weak local fit at the final step.** Stripe is the default but does not list Sri Lanka, delivery is one flat price, and Sinhala lists return nothing.
6. **No visibility.** There is no error monitoring, no analytics and no tested backup plan.

## Competitive position

| Against | Position |
|---|---|
| Papier, Papersmiths, Journal Shop, Ohh Deer | Behind on browsing, photos, delivery dates and gifting. Ahead on school lists and quotes |
| Cult Pens | Shows rupee prices, so it is a real rival for premium pens. Hard to beat on range; beat it on speed and cash on delivery |
| **Atlas MyShop** | **The rival to watch.** It sells ready lists for pre-school to grade 11 today, but by grade only, almost all in its own brand, and with no replacements offered |
| Kapruka | Sells grade lists with wide delivery and an established name |
| Officestationery.lk | Strong on WhatsApp and quotes for offices |

## Key opportunities

1. **School List Hub** in three languages, with swaps and WhatsApp sharing.
2. **The Rs 6,000 stationery allowance.** 1.5 million students receive it for 2027, worth up to Rs 9 billion. Offer packs near that amount, and ask whether online sellers can accept the vouchers.
3. **My School Bucket:** one basket for several children, packed per child.
4. **Offices and tuition classes:** make the existing quote tool easy to find and easy to repeat.
5. **Printed name labels:** a cheap first test of personalisation.

## What to do next

| Step | Action |
|---|---|
| Now | Remove invented claims and fix the site address on the live demo (R10, R11) |
| Next | Complete Phase 1 and prove PayHere before any real order |
| By 26 April 2027 | Pilot school lists with five schools for Term 2 |
| Before the 2028 school year | Full launch of the hub, packs and saved children |

The January 2027 rush starts on 4 January. **We advise against rushing to catch it** with today's payment and pricing faults.

**Date to note:** part of Sri Lanka's data protection law applies from 1 January 2027 ([gazette](https://www.dpa.gov.lk/Gazet/2498-16_E.pdf)).

## Limits of this audit

- The live site runs in demo mode with the cart disabled. Cart, checkout and admin were checked in code, not with real orders.
- No local build or tests were run, since installing packages was not allowed. CI on `main` is green.
- Competitors were browsed anonymously. Their checkouts, accounts and admin systems were not seen; such items are marked Unknown.
- Papier's filled basket, Staples and Target could not be checked in our browser.
- Value scores are judgements. No sales or visitor data exists yet.
- Some facts came only from web search. They are labelled where used.

## Reports

| File | Contents |
|---|---|
| [02](02_EXISTING_FEATURE_INVENTORY.md) | Every feature, its status and source files |
| [03](03_COMPETITOR_ANALYSIS.md) | Store profiles with links |
| [04](04_FEATURE_GAP_ANALYSIS.md) | Gaps and why they matter |
| [05](05_RECOMMENDED_FEATURES.md) | 50 scored recommendations |
| [06](06_STATIONERY_SPECIFIC_OPPORTUNITIES.md) | School, gift and bulk ideas for Sri Lanka |
| [07](07_TECHNICAL_AUDIT.md) | Defects, risks and area ratings |
| [08](08_IMPLEMENTATION_ROADMAP.md) | Five phases with dependencies |
| [09](09_COMPETITIVE_FEATURE_MATRIX.md) | Feature-by-feature comparison |
