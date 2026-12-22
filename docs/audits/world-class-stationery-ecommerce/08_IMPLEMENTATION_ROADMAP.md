# 08 — Implementation Roadmap

A proposed order of work for the 50 recommendations in [05](05_RECOMMENDED_FEATURES.md). **No work has started, and each phase needs the owner's approval.**

Complexity (L, M, H) compares items with each other. It is not a time estimate. Target dates follow the [2027 school terms](https://newsfirst.lk/2026/08/21/2027-school-term-schedule-released) and are goals, not promises.

## Overview

| Phase | Goal | Items | Suggested target | Ready when |
|---|---|---|---|---|
| 1 Critical fixes | Safe to take real money | R01–R14 | Before any real order | A test customer can buy, be declined, retry, cancel and be refunded, with correct stock and price each time |
| 2 Essential improvements | Easy to shop in Sri Lanka | R15–R32 | School lists live for Term 2 (26 April 2027) | A parent can complete a school list on a phone, in their language, with a true delivery date |
| 3 Advanced shopping | Better choice and bigger baskets | R33–R40 | During Terms 2 and 3 | Guides, refills and gifts are in use and measured |
| 4 Differentiators | Reasons to choose WriteSpace | R41–R47 | Before the 2028 school year | Partner schools and saved children bring repeat orders |
| 5 Long-term platform | Use a full year of data | R48–R50 | 2028 onward | Decisions use our own sales history |

```mermaid
flowchart LR
  P1[Phase 1<br/>Critical fixes] --> C[Real catalogue<br/>and photos]
  C --> P2[Phase 2<br/>Essential]
  P2 --> P3[Phase 3<br/>Advanced]
  P2 --> P4[Phase 4<br/>Differentiators]
  P3 --> P5[Phase 5<br/>Long term]
  P4 --> P5
```

---

## Decisions and inputs needed from the owner

These hold up work more than code does.

| Needed | Blocks | Already tracked as |
|---|---|---|
| Real products, prices and photos | R03 testing, R10, R25, all launch work | RCAT-02 (demo site only; loading the live database is not tracked) |
| PayHere merchant account and Business App keys | R09 | NEXT-001d |
| Production Supabase, Resend and site address | R11, R13, first real order | – |
| Courier rate cards | R20, R39 | – |
| One returns period: 7 or 14 days | R10 | – |
| Native Sinhala and Tamil reviewers | R23, R24 | NEXT-010d |
| WhatsApp Business and SMS provider | R21, R22, R40 | CUST-06 (SMS) |
| Local legal review of the privacy notice | R14 | – |

---

## Phase 1 — Critical fixes

| Order | Item | Complexity | Depends on |
|---|---|---|---|
| 1 | R10 Truthful storefront | L | Returns decision |
| 2 | R11 Launch configuration | L | Site address |
| 3 | R01 Working promotions and limits | L | – |
| 4 | R06 Block unpublished items | L | – |
| 5 | R04 Safe payment results | M | – |
| 6 | R05 Correct stock and refunds | M | R04 |
| 7 | R02 Correct pack pricing | M | R05, for partial refunds |
| 8 | R03 Full-catalogue paging and filters | M | – |
| 9 | R07 Safe product editing | M | – |
| 10 | R08 Password reset and safe sign-in | L | – |
| 11 | R12 Abuse and security protection | M | – |
| 12 | R13 Monitoring, analytics and backups | M | Production accounts |
| 13 | R09 PayHere as main gateway | M | R04, R05, merchant account |
| 14 | R14 Data protection readiness | M | Legal review |

**Why start with R10 and R11:** the site is public now, so its claims and address are already visible.
**Data protection:** part of the law applies from [1 January 2027](https://www.dpa.gov.lk/Gazet/2498-16_E.pdf). R14 must be finished before real customer data is collected.

**Overlap with the current plan:** R04, R05, R08 and R12 cover much of AUD-05 to AUD-14 in `docs/AUDIT_FIX_PLAN.md`. Merge them there instead of tracking them twice.

## Phase 2 — Essential ecommerce improvements

| Group | Items | Complexity | Depends on |
|---|---|---|---|
| **School lists** | R24 Local-language matching | M | Reviewer for word lists |
| | R25 School list hub | M | R02, R03, real catalogue |
| | R15 Collections, then R16 Back-to-school page | L, L | R25 for links |
| **Phone shopping** | R17 Mobile fixes | L | – |
| | R18 Navigation | M | R15 |
| | R26 Variant choice | M | Size, ruling and colour data |
| | R27 Cart and search box | L | R10 photos |
| **Delivery and trust** | R19 Address and phone | M | – |
| | R20 Delivery price and date | M | R19, courier rates |
| | R21 Cash-on-delivery confirmation | M | R19 |
| | R22 WhatsApp updates | M | R14, provider |
| | R28 Order self-service | M | R05 |
| **Language and quality** | R23 Sinhala and Tamil | H | Native review |
| | R29 Speed and images | M | Real photos |
| | R30 Accessibility | M | – |
| | R31 Rich search results | L | R11, R20 |
| **Staff tools** | R32 Admin that scales | M | R05 for correct refunds |

**Pilot for Term 2:** five schools and three grades each, using R24 and R25 with lists entered by staff.

## Phase 3 — Advanced shopping experience

| Item | Complexity | Depends on |
|---|---|---|
| R33 Refills and matching items | L | Real catalogue |
| R34 Gift service | L | R15 |
| R37 Buying guides | L | R31 |
| R36 Product finder | M | R03, R26 |
| R38 Buy now, pay later | M | R04, provider agreement |
| R39 Courier booking | M | R19, R20, courier account |
| R40 Phone sign-in | M | R12, SMS provider |
| R35 E-gift cards | H | R05, accounting advice |

## Phase 4 — Differentiating features

| Item | Complexity | Depends on |
|---|---|---|
| R41 Name labels, then personalised books | M | Local printer |
| R42 Build-your-own kit | M | R02 |
| R43 My School Bucket | M | R25, R14 |
| R46 Business accounts | M | R32 |
| R44 School and teacher portal | H | R25, five or more active partner schools |
| R45 List photo upload | H | R24, test on 50 real lists |
| R47 Stationery allowance vouchers | H | Ministry answer |

**Start now without code:** ask the Ministry about vouchers (R47), and invite five schools to share lists (R44).

## Phase 5 — Long-term platform capabilities

| Item | Complexity | Depends on |
|---|---|---|
| R48 Replenishment reminders | M | R22, one year of orders |
| R50 Referral credit | M | R05, owner decision CUST-09 |
| R49 Demand forecasting | H | R32, one full school year of data |

---

## Longest dependency chain

`R04 payments → R05 stock and refunds → R02 pack price → R25 school list hub → R43 My School Bucket`

A delay in payments and refunds delays every school feature. That is why they come before anything visible.

## Rules for every phase

1. Ship one recommendation at a time, with a test for the original problem.
2. Add a browser test for buy, decline, cancel and refund before Phase 1 closes, and run it in CI (T34).
3. Measure with R13 before and after. If an item does not help, stop it.
4. Do not start Phase 4 software until people are using school lists.
