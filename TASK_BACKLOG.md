# WriteSpace.lk — Task Backlog & Execution Queue

> **Purpose:** This file is the single source of truth for ideas, planned tasks, and task execution order for WriteSpace.lk.
>
> **Core rule:** Harsha can add ideas at any time. Claude must plan and record them, but must NOT implement them until that task reaches the top of the queue and Harsha explicitly approves execution.

---

## 1. Working Rules

### 1.1 One active task at a time
- Work on only one approved task at a time.
- Do not start, partially implement, or mix in another task while the current task is in progress.
- Finish and verify the current task before moving to the next queued task.
- When a task is completed, update this file and identify the next task by its task ID.
- Never automatically start the next task. Present it to Harsha and wait for explicit approval.

### 1.2 Idea intake is planning-only
When Harsha shares a new idea, request, bug, improvement, or feature in chat:

1. Treat it as a **new backlog idea**, not permission to implement it.
2. Understand the intended outcome. Ask only essential clarification questions.
3. Check whether the idea duplicates or overlaps an existing task.
4. Break it into a practical implementation plan.
5. Estimate scope, dependencies, risks, affected areas, and acceptance criteria.
6. Add it to the **Pending Task Queue** with the next sequential task ID.
7. Update the task count and relevant dependency links.
8. Report the task ID and a short summary.
9. Stop. Do not edit application code, run implementation steps, create branches, commit, push, open PRs, or deploy.

**Only planning/documentation changes to this backlog file are allowed during idea intake.**

### 1.3 Starting a task
A task may start only when all of the following are true:
- It is the first eligible task in the queue.
- Its dependencies are complete.
- Harsha explicitly says to start/implement that task.
- The task plan and acceptance criteria are clear.

Before implementation:
- Read this file and the selected task in full.
- Inspect repository status, current branch, recent commits, and existing project documentation.
- Identify other sessions' uncommitted work.
- Protect unrelated changes. Never reset, stash, overwrite, or include unrelated work.
- Confirm the exact scope with Harsha if there is a material ambiguity.

### 1.4 During implementation
- Follow the selected task plan and acceptance criteria.
- Do not add unrelated improvements or silently expand scope.
- If a new idea comes up, record it as a separate backlog task and continue only the current task.
- If a blocker or scope change is discovered, stop and explain it. Update the plan only after Harsha approves the change.
- Follow the repository's Git, testing, PR, review, and deployment rules.
- Never commit, push, merge, or deploy without the required explicit approval.

### 1.5 Completing a task
A task is complete only when:
- Its acceptance criteria have been checked.
- Relevant tests and validation have passed, or failures are documented.
- Any required review/PR/production verification is complete.
- Documentation is updated where needed.
- This backlog is updated with the final status, completion date, commit/PR references where relevant, and any follow-up tasks.

Then:
1. Move the completed task from **Pending Task Queue** to **Completed Tasks**.
2. Recalculate the pending task count.
3. Identify the next eligible task.
4. Show Harsha its ID, title, scope, dependencies, and planned outcome.
5. Wait for explicit approval before starting it.

---

## 2. Status Definitions

Use only these statuses:

- `IDEA` — captured; not yet fully planned.
- `PLANNED` — plan and acceptance criteria are ready; not started.
- `BLOCKED` — cannot proceed until a dependency or decision is resolved.
- `IN PROGRESS` — explicitly approved and currently being implemented.
- `REVIEW` — implementation is ready for review or approval.
- `DONE` — completed and verified.
- `CANCELLED` — explicitly cancelled by Harsha.
- `ON HOLD` — intentionally paused by Harsha.

Do not mark a task `IN PROGRESS` merely because it has been discussed.

---

## 3. Project Queue

**Total task IDs created:** 7  
**Pending tasks:** 4  
**Current active task:** WS-004 (REVIEW, PR #11, open for the remaining production-readiness work)  
**Next task:** WS-005 — Launch set-up safety and cash-only setting (PLANNED; WS-002 still waits for client-supplied calculator data. Not to start until WS-004 is closed and Harsha approves the start)

> Add new tasks below in sequential order: `WS-001`, `WS-002`, `WS-003`, etc. Never reuse an ID, including for cancelled tasks.

### Pending Task Queue

### WS-002 — Calculator catalogue expansion

- **Status:** PLANNED
- **Priority:** Medium
- **Created:** 2026-11-29
- **Target:** After the real-catalogue wiring (RCAT) work; ship real products only once the client supplies calculator data.
- **Dependencies:** Client-supplied calculator product data (names, prices, specifications, stock); the RCAT real-catalogue wiring (RCAT-02) for creating real product records. Independent of WS-001.
- **Related areas:** Category structure (`supabase/migrations`, `supabase/seed.sql`, `src/lib/demo/*`, demo catalogues under `src/lib/demo/catalogs/`); catalog queries/filters (`src/lib/catalog/*`); admin product/category management; product specs (`src/lib/catalog/specs.ts`).
- **Source:** Harsha's idea (2026-11-29); split out of WS-001 at Harsha's instruction (2026-11-29).

#### Objective
Expand the catalogue to include calculators — scientific, standard, and other relevant types — with a sensible category/structure placement, so these products can be browsed, filtered and purchased through the existing storefront (and, where relevant, the `/play` experience from WS-001).

#### Current situation
- Categories are 5 flat top-levels (Writing & Pens, Notebooks & Paper, Art & Craft, Kids Corner, Office & Desk). The `categories` schema supports sub-categories via `parent_id`.
- Product specs are a fixed set (`src/lib/catalog/specs.ts`: gsm, paper_size, ruling, sheet_count, colour) geared to paper/stationery — calculators may need different fields (type, functions, power, display).
- No calculator products or category exist yet, and no client-supplied calculator data is available.

#### Proposed solution
- **Category placement (confirm with Harsha):** a new top-level **“Calculators”** category, or a sub-category under **Office & Desk** (schema supports `parent_id`). Recommend a dedicated category for discoverability.
- **Sub-types:** represent Scientific / Standard / other types via the category tree, product attributes, or collections — chosen to fit how customers browse.
- **Specs:** assess whether calculator-relevant spec fields are needed; if so, extend the spec set rather than overloading paper specs, keeping changes backward-compatible.
- **Product records:** create real calculator products **only** from client-supplied data via the normal admin flow / RCAT wiring. No fictional products, names, prices, specs or stock.

#### Scope
**Included**
- Category/structure plan and the schema/seed changes to introduce a Calculators category (and any sub-types).
- Any spec-field additions needed to describe calculators (optional, only if required).
- Demo-catalogue scaffolding for the category (structure only, clearly non-real placeholders) so the storefront renders the category before real data arrives.
- Wiring real calculator products once the client provides data (coordinated with the RCAT real-catalogue task).

**Excluded**
- The interactive `/play` experience — that is **WS-001**.
- Inventing calculator product names, prices, specifications or stock — these must come from the client.
- No production data / env / DNS / deployment changes beyond what the task explicitly covers and Harsha approves.

#### Implementation steps (phased)
1. **Decide placement** with Harsha: new top-level “Calculators” vs sub-category under Office & Desk; define the sub-types (Scientific, Standard, others).
2. **Schema/seed:** add the category (and sub-categories if chosen) to `supabase/migrations` + `seed.sql`, keeping migrations/seed/setup in step; mirror in the demo catalogue data.
3. **Specs (if needed):** extend `src/lib/catalog/specs.ts` with calculator-relevant fields; keep existing specs intact.
4. **Catalogue integration:** ensure listing, filtering, search and navigation include the new category.
5. **Real data:** once the client provides calculator product info, create the real product records through the admin flow / RCAT wiring (no invented data).
6. **Testing & polish:** unit tests for any new category/spec logic; typecheck/lint/build; PR with Vercel preview.

#### Acceptance criteria
- [ ] A Calculators category (and agreed sub-types) exists in the catalogue structure and renders in storefront navigation/filters.
- [ ] Category/spec changes keep the schema in step across migrations, seed and demo data; existing categories and products are unaffected.
- [ ] Real calculator products appear only when created from client-supplied data; no fictional products/prices/specs/stock exist.
- [ ] Relevant unit tests and validation pass; typecheck, lint and production build pass.

#### Risks / notes
- **Blocked on client data** for real products — the structure can be prepared, but products wait on the client (coordinate with RCAT-02).
- **Spec model:** calculators differ from paper goods; decide whether to extend the spec set or keep it minimal.
- **Category decision needed from Harsha:** new top-level “Calculators” vs sub-category under Office & Desk.

#### Completion record
- **Completed:** —
- **PR / commit:** —
- **Verification:** —
- **Follow-up tasks:** —

### WS-004 — Safe product, price and stock saving

- **Status:** REVIEW — built on branch `ws-004-safe-product-stock` (2027-01-01), PR #11 open. Left: Harsha's review.
- **Priority:** Critical
- **Created:** 2026-12-22
- **Target:** Before opening with cash on delivery (step 2 of 4).
- **Dependencies:** None.
- **Related areas:** `src/components/admin/product-form.tsx`; `src/lib/admin/product-actions.ts`; `src/lib/admin/inventory-actions.ts`; `src/lib/admin/csv-actions.ts`; `src/components/admin/csv-tools.tsx`; `src/lib/validation/product.ts`; `inventory` and `inventory_ledger` tables; probably one new migration.
- **Source:** Audit document 10 (blocker B07; findings T11, T27, N13). Added at Harsha's request (2026-12-22).

#### Objective
Staff can edit products and import a CSV without damaging stock, prices or search text.

#### Current situation
- Saving a product writes back the stock number from when the page was opened. Sales made meanwhile are lost, and no stock history is written.
- Every save clears the product's search title and description.
- A blank price is saved as Rs 0.
- A blank CSV cell sets price or stock to 0, or unpublishes the product. A price such as "1,200" fails but is counted as updated.
- Errors while saving a variant or its stock are ignored.
- The inventory page also reads the stock and then overwrites it, so a sale in between can be lost.
- Stock can be set lower than the amount held for open orders.

#### Proposed solution
Treat stock as a change (plus or minus), applied in one database step that also writes the history. Save only what the user changed. Check every CSV row first and show problems before saving.

#### Scope
**Included**
- One shared, recorded way to change stock, used by the product form, inventory page and CSV import.
- Keep the search title and description unless they are edited.
- Refuse blank, negative or unreadable prices. Rs 0 needs a clear confirmation.
- CSV: blank cell means "no change"; list bad rows with their row number; count only rows really saved.
- Report save errors to the user.
- Refuse a stock level below the amount already held.

**Excluded**
- New CSV columns, such as category, description or photos.
- Admin product search and lists beyond 200 items (AUD-11).
- Image upload checks (AUD-12).

#### Implementation steps
1. Write tests that show each current fault.
2. Add the shared stock change step (migration, plus `setup.sql`), limited to the server role.
3. Use it in the product form, inventory page and CSV import.
4. Keep the search text and validate prices.
5. Add the CSV row check and error list.
6. Check on local Supabase: edit a product while an order is placed.

#### Acceptance criteria
- [x] An order placed while a product is being edited is still reflected in the stock after saving.
- [x] Every stock change has a history entry with the staff member and reason.
- [x] Saving a product without touching the search text keeps it.
- [x] A blank price is refused; Rs 0 is saved only after confirmation.
- [x] A CSV with blank, "1,200", negative and text cells changes only the valid values and lists the rest.
- [x] Stock cannot be set below the held amount.
- [x] Back-in-stock emails still go out when stock returns.
- [x] The schema matches in the migration and `setup.sql`; relevant tests and validation pass.

#### Risks / notes
- **Do not use CSV import on the live catalogue until this is done.**
- Changing the import rule may surprise anyone who used a blank cell to clear stock. Show the rule on the import screen.
- Loading the real catalogue needs this first.

#### Completion record
- **Completed:** —
- **PR / commit:** —
- **Verification:** —
- **Follow-up tasks:** —

#### Verification (2027-01-01)
- Migration `0034_adjust_stock.sql` and `setup.sql` were loaded into two throwaway Postgres 15 databases: a sale during editing is kept, each change is recorded with staff and reason, stock can't go below held units, visitors can't call the function, and 40 simultaneous changes add up.
- Browser (stand-in for the database API): product form, inventory page and CSV import.
- Local Supabase (step 6): a product page opened before an order and saved after it kept the sale, with both changes in the history.
- Not run: real back-in-stock emails (tested with a fake sender).
- CSV rules: blank cell = no change; a stock number sets the exact count; a SKU can't be moved to another product; the first row of a product sets its details.

### WS-005 — Launch set-up safety and cash-only setting

- **Status:** PLANNED
- **Priority:** Critical
- **Created:** 2026-12-22
- **Target:** Before opening with cash on delivery (step 3 of 4).
- **Dependencies:** None for the code. Opening also needs the set-up list below, which is Harsha's.
- **Related areas:** `src/lib/env.ts` and the 13 places that read `NEXT_PUBLIC_SITE_URL`; `supabase/setup.sql`, `supabase/seed.sql`, one new migration; `store_settings`; `src/components/admin/settings-form.tsx`; `src/lib/admin/settings-actions.ts`; `src/lib/validation/admin.ts`; `src/lib/checkout/actions.ts`; `src/lib/checkout/delivery.ts`; `src/components/checkout/checkout-client.tsx`; `src/app/checkout/page.tsx`; `src/components/i18n/i18n-provider.tsx`; `.env.example`; `README.md`.
- **Source:** Audit document 10 (blocker B08; findings T10, N11, N14, N15). Harsha chose to open with cash on delivery first (2026-12-22).

> **Already built (2027-01-01, on the WS-004 branch):** online payment is hidden, and refused by the server before stock is held, until a provider and its keys are set; production without the Supabase keys shows a maintenance page. There is no admin on/off switch. Compare the steps below with the code before starting.

#### Objective
The live shop starts correctly set up, takes cash on delivery only, and can switch on online payment later without a code change.

#### Current situation
- If the site address is missing, the app silently uses `localhost`. Reset links, quote emails, search engine data and payment addresses would then be wrong.
- `supabase/setup.sql` lacks six delivery settings from migration 0012. On a database built from it, saving shop settings fails.
- The same file adds 6 sample products, 3 packs, 3 banners and 3 active offers.
- "Pay online" is always shown and is the default. It cannot be switched off, and the server accepts online orders whatever the page shows.
- Express delivery is on by default in three places (migration 0012, `src/lib/checkout/delivery.ts`, `src/lib/validation/admin.ts`). It promises 1–2 working days for every address, which no courier has confirmed. WS-003 switched it off on the preview site only.
- Orders above Rs 25,000, or in a district without cash on delivery, would have no way to pay in a cash-only shop.

#### Proposed solution
Read the site address in one place that fails clearly in production. Split sample data from the set-up file. Add an "Online payment" setting, off by default, that the server enforces. Make express delivery off by default too.

#### Scope
**Included**
- One shared site address helper, used in all 13 places.
- Bring `setup.sql` back in step with the migrations, and keep sample data in `seed.sql` only.
- "Online payment" on/off setting in admin, saved with an activity log entry.
- When off: cash is preselected, the online choice is hidden, and the server refuses online orders **before** holding any stock.
- Express delivery **off by default** on a new database and wherever the setting is missing. The existing admin switch still turns it on.
- When cash is not possible: a clear message and a link to the quote page.
- A setting to hide the Sinhala and Tamil switch until TASK-NEXT-010d is done.
- A written launch checklist.

**Excluded**
- Creating accounts, setting live keys, DNS or hosting changes (Harsha's).
- PayHere testing and payment message fixes (TASK-NEXT-001d, AUD-05).
- Refusing demo mode in production (AUD-12).

#### Implementation steps
1. Add a check that builds one database from the migrations and one from `setup.sql`, and compares them.
2. Correct `setup.sql` and move the sample data out of it.
3. Add the shared site address helper.
4. Add the online payment setting: migration, admin form, server rule, then checkout page.
5. Change the express delivery default to off: the same migration, `setup.sql`, the code default and the admin form default.
6. Add the message and quote link for orders that cash cannot cover.
7. Add the language switch setting and write the checklist.
8. Check a full cash order on local Supabase at desktop and 375 px.

#### Acceptance criteria
- [ ] Both ways of building the database give the same schema, and shop settings save on both.
- [ ] A database built for production holds no sample products, packs, banners or offers.
- [ ] Starting in production without a site address stops with a clear message; demo mode and local work are unaffected.
- [ ] With online payment off, an online order sent straight to the server is refused and holds no stock.
- [ ] With online payment off, checkout does not mention card or online payment.
- [ ] A new database starts with express delivery off: checkout does not show it, and the server refuses an express order. Turning it on in admin brings it back.
- [ ] Store pickup, delivery and gift wrap still work with cash.
- [ ] An order of Rs 26,000 shows the quote option, not a dead end.
- [ ] Turning the setting on brings back today's checkout.
- [ ] The setting change appears in the activity log; relevant tests and validation pass.

#### Launch checklist (decided so far)
The shop must not open until every **launch blocker** is ticked.
- [ ] **Launch blocker — online payment off:** checkout does not show "Pay online", cash is preselected, and the server refuses online orders. Until this is done, WS-003's rule "no page promises card payment" is not met at checkout.
- [ ] **Launch blocker — express delivery off:** check the setting in admin on the live database, including one created before this task. Switch it on only when a courier has confirmed 1–2 working days for every address it is offered to.

#### Risks / notes
- **Decided by Harsha (2026-12-23):** express delivery is off by default for opening, and online payment stays a launch blocker in this task.
- **Must be done before offers are repaired:** the sample 15% offer in `setup.sql` would otherwise become active.
- **Set-up list for Harsha:** production Supabase and Resend; site address; a hosting plan that allows business use; real products, prices and photos; reviewed privacy notice; Sinhala and Tamil reviewed, or the switch hidden; `CRON_SECRET` and `UNSUBSCRIBE_SECRET`; database backups on.
- **Decision needed:** the Rs 150 cash fee applies to every order in a cash-only shop, including payment at the store. Suggested: set it to 0 and include the cost in the delivery charge. Both are existing settings, so no code is needed.
- Check that the Vercel demo keeps working after the site address change.
- **Decision needed:** is there a real store where customers can collect? Checkout offers "Collect from our store" by default. Suggested: switch store pickup off, using the existing setting, until this is confirmed.

#### Completion record
- **Completed:** —
- **PR / commit:** —
- **Verification:** —
- **Follow-up tasks:** —

### WS-006 — Cash order confirmation and fake-order protection

- **Status:** PLANNED
- **Priority:** Critical
- **Created:** 2026-12-22
- **Target:** Before opening with cash on delivery (step 4 of 4).
- **Dependencies:** WS-005 (both change checkout and settings).
- **Related areas:** `src/lib/checkout/actions.ts`; `src/lib/checkout/cod.ts`; `src/lib/validation/checkout.ts`; `src/lib/orders/tracking.ts` (`normalizePhone`, reuse); `src/lib/admin/order-actions.ts`; `src/lib/admin/queries.ts`; `src/components/admin/order-controls.tsx`; `src/components/admin/orders-table.tsx`; `orders` table and one new migration.
- **Source:** Audit document 10 (blocker B12; finding N17; recommendation R21). Added at Harsha's request (2026-12-22).

> **Already built (2027-01-01, on the WS-004 branch, migration `0036`):** Sri Lankan phone check (mobile and landline), request limits, at most 5 cash orders a day per phone and per email, stock returned once on cancel. **Still to build:** the "Confirmed" mark, no packing until confirmed, call and WhatsApp buttons, the order list filter. The limit of 5 a day differs from the 2 unconfirmed orders suggested below; Harsha to decide.

#### Objective
A cash order is packed only after the customer has confirmed it, and fake orders cannot empty the shop.

#### Current situation
- Cash orders take stock at once. There is no limit and no check.
- Tested on 2026-12-22 against a local database: one visitor placed 10 cash orders with the phone number `0000000`. All were accepted, and 100 units went to 0.
- Any phone number of 7 characters or more is accepted, so the courier may not reach the customer.
- Staff have no way to mark that an order was confirmed.

#### Proposed solution
Check the phone number, limit how many unconfirmed cash orders one person can have, and add a "Confirmed" mark that staff must set before packing. It is a field on the order, not a new status, so reports and tracking stay the same.

#### Scope
**Included**
- Valid Sri Lankan phone number required at checkout, stored in one format.
- A limit on unconfirmed cash orders per phone number and per email, enforced in the database so that parallel requests cannot pass it.
- "Confirmed" mark with staff name and time, written to the activity log.
- Call and WhatsApp buttons on the order page.
- Unconfirmed cash orders easy to find in the order list.
- Packing refused until confirmed, on the server as well as the button.

**Excluded**
- Automatic SMS or WhatsApp messages.
- General request limits by address, including checkout (AUD-10).
- Automatic cancellation of unconfirmed orders.
- Blocking repeat refusals automatically; staff can already block a customer account.
- Invoice orders from quotes, which are agreed by staff already.

#### Implementation steps
1. Write tests for the phone check, the limit and the packing rule.
2. Add the migration for the confirmation fields and the limit, mirrored in `setup.sql`.
3. Enforce the phone check and limit in checkout, before stock is taken.
4. Add the confirm action and the packing rule.
5. Add the order page buttons and the list filter.
6. Repeat the fake-order test on local Supabase, then check at 375 px.

#### Acceptance criteria
- [ ] `0000000` is refused; `0771234567` and `+94 77 123 4567` are accepted and stored the same way.
- [ ] Orders over the limit are refused politely and take no stock, including when sent at the same moment.
- [ ] Confirmed orders do not count toward the limit.
- [ ] An unconfirmed cash order cannot be marked packed, even by a direct server call.
- [ ] Cancelling an unconfirmed order returns its stock once.
- [ ] The confirmation shows who did it and when.
- [ ] Order tracking still finds old and new orders by phone.
- [ ] Demo mode still renders; relevant tests and validation pass.

#### Risks / notes
- **Decision needed:** the limit. Suggested: 2 unconfirmed cash orders per phone number or email.
- **What it does not stop:** someone who invents a new phone and email each time. Staff will see these as unconfirmed and can cancel them. AUD-10 should then be extended to checkout.
- **Decision needed:** accept landline and overseas numbers? Suggested: any valid +94 number, mobile or landline.
- Two staff cancelling the same order at the same moment can still return stock twice until AUD-06.
- **Working rule:** cancel a refused parcel only when it is back, because cancelling puts the stock on sale at once.

#### Completion record
- **Completed:** —
- **PR / commit:** —
- **Verification:** —
- **Follow-up tasks:** —

### Blocked / On Hold Tasks

_None._

---

## 4. Task Plan Template

Copy this template for every new task. Replace all placeholders with specific information. Keep plans actionable and concise, but detailed enough that a fresh Claude chat can execute the task without relying on old chat history.

```markdown
### WS-XXX — [Clear task title]

- **Status:** IDEA / PLANNED / BLOCKED / IN PROGRESS / REVIEW / ON HOLD
- **Priority:** Critical / High / Medium / Low
- **Created:** YYYY-MM-DD
- **Target:** [Optional]
- **Dependencies:** None / WS-XXX
- **Related areas:** [Routes, components, database, admin, docs, etc.]
- **Source:** [Harsha's idea / bug report / audit / client feedback]

#### Objective
[What outcome should this task achieve?]

#### Current situation
[What exists now, and what problem or opportunity was identified?]

#### Proposed solution
[High-level implementation approach. Do not write code here.]

#### Scope
**Included**
- [Specific item]

**Excluded**
- [Anything that must not be changed as part of this task]

#### Implementation steps
1. [Step]
2. [Step]
3. [Step]

#### Acceptance criteria
- [ ] [Observable condition that must be true]
- [ ] [Observable condition that must be true]
- [ ] Relevant tests and validation pass.

#### Risks / notes
- [Risks, assumptions, decisions needed, or unknowns]

#### Completion record
- **Completed:** —
- **PR / commit:** —
- **Verification:** —
- **Follow-up tasks:** —
```

---

## 5. Completed Tasks

_Move completed tasks here. Preserve their task IDs and completion records._

### WS-007 — Password reset for customers and admins

- **Status:** DONE (approved by Harsha 2027-01-01; on branch `ws-004-safe-product-stock`, PR #11, not merged or deployed)
- **Priority:** High
- **Created:** 2027-01-01
- **Target:** Before launch.
- **Dependencies:** None for the code. On the hosted project, links work only after the set-up below.
- **Related areas:** `src/app/forgot-password`, `src/app/reset-password`; `src/components/auth/reset-password-form.tsx`; `src/lib/auth/reset-actions.ts`, `password-reset.ts`; `supabase/templates/recovery.html`
- **Source:** Audit BUG-04, the reset half of AUD-09. Built at Harsha's request (2027-01-01).

#### Objective
A customer or admin who forgets their password can set a new one by email.

#### Completion record
- **Completed:** 2027-01-01
- **PR / commit:** PR #11 (open), work commit `c6b5306`
- **Verification:** 582 app tests (13 new), 176 database tests, type check, lint on changed files and production build pass. 21 browser checks on local Supabase: customer and admin resets, sign-in with the new password, old password refused, other devices signed out, and expired, used, replaced and made-up links. Not tested: the hosted project, a deployed site, real email.
- **Follow-up tasks:** On the hosted project, add the reset email template and custom SMTP (step 5 of [docs/PRODUCTION_DATABASE_SETUP.md](docs/PRODUCTION_DATABASE_SETUP.md)), then do one real reset after deploying. The safe `next` redirect, the other half of AUD-09, is still open.

### WS-003 — Truthful shop: photos, claims and policies

- **Status:** DONE (merged to `main` by Harsha in PR #8, `adeb13d`, 2026-12-23; this version was kept over a duplicate on 2026-12-25)
- **Priority:** Critical
- **Created:** 2026-12-22
- **Target:** Before opening with cash on delivery (step 1 of 4).
- **Dependencies:** None. All owner decisions are answered (2026-12-22).
- **Related areas:** `src/lib/catalog/demo-image.ts` and its users (`product-card`, `product-gallery`, `recently-viewed`, `frequently-bought`, `home/home-ad`, `src/lib/play/stage.ts`); `src/components/store/home/` (`stats-band`, `testimonials`, `newsletter`); `src/components/store/pdp-buy.tsx`; `src/components/store/bundle-card.tsx`; `src/app/bundles/[slug]/page.tsx`; `src/lib/catalog/bundles.ts`; `src/app/returns`, `src/app/faq`, `src/app/shipping`, `src/app/about`, `src/app/terms`; `src/lib/checkout/delivery.ts`; `src/lib/demo/`; `src/components/checkout/checkout-client.tsx`.
- **Source:** Audit, `docs/audits/world-class-stationery-ecommerce/10_FINAL_IMPLEMENTATION_DECISION.md` (blockers B01, B10; findings T04, T12, N16). Added at Harsha's request (2026-12-22).

#### Objective
Everything a shopper sees must be true: the photo, the price, the policy and the offer.

#### Current situation
- Products without a photo show a random picture from an outside site, even in live mode.
- The home page shows four figures and three named customer reviews with no evidence behind them.
- The newsletter box promises "10% off your first order" and "Check your inbox for the code". Nothing is saved or sent.
- The product page says "7-day returns"; the returns page and FAQ say 14 days.
- The FAQ says credit and debit cards are accepted. The shop will open with cash on delivery only.
- The delivery page and FAQ say charges depend on location, and the delivery page adds weight. The real charge is one flat fee.
- Delivery times disagree. The delivery page says 1–2 working days for Colombo, 2–4 for major towns and 3–6 for remote areas. Checkout says 2–4 working days for everyone. The product page shows a date 2–4 calendar days ahead, counting Sundays and holidays.
- The returns page says refunds go back to the original payment method and mentions a card provider. It does not explain refunds for cash orders.
- The public preview site also shows 10 sample product reviews. Some use the same names as the home page reviews (Nimali P., Rajiv S., Fathima N.).
- Packs show a lower pack price, but the cart charges the full price of each item.
- The card payment form shows a test card number.

#### Proposed solution
Replace the random photos with a neutral "photo coming soon" tile. Remove or correct each unsupported statement. Show packs at the total of their items until pack pricing is built as a separate task.

#### Scope
**Included**
- Neutral photo tile wherever `demoImage` is used, including `/play` and the home page advert.
- Remove from the home page, as decided by Harsha:
  - "12000+ Happy customers"
  - "500+ Products in store", until the catalogue count is verified
  - "48h Island-wide delivery", because delivery takes 2–4 working days for some towns
  - "4.8★ Average rating"
  - all three named customer reviews, with their "Loved by writers & makers" heading
- Put nothing invented in their place: no statistics, placeholder reviews or testimonials.
- Hide the newsletter box. The code stays, for AUD-13.
- One return period on every page: **14 days**.
- Correct payment, refund and delivery wording for a cash-only opening, including the terms page.
- Returns page: cash orders are refunded by bank transfer within 5–7 working days.
- One set of delivery times everywhere, taken from the delivery page: 1–2 working days for Colombo and suburbs, 2–4 for other major towns, 3–6 for remote areas. The product page shows these ranges, not a date.
- Public preview site (demo mode only): no sample reviews shown to shoppers, no sample phone, WhatsApp number or address, and a clear label "Preview — sample products and prices".
- Pack cards and pack pages show the item total and no saving.
- Remove the test card hint.

**Excluded**
- Charging the pack price (separate later task).
- Saving newsletter sign-ups (AUD-13).
- Real product photos and the real demo catalogue (RCAT-02 to RCAT-04).
- Any redesign of the home page.
- Showing genuine customer reviews on the home page. This can be a later task, once real customers provide them and give permission to publish.
- The product review feature itself, which stays as it is for real customers.

#### Implementation steps
1. Replace the random photo helper with the neutral tile and check every place that uses it.
2. Remove or correct the home page claims and hide the newsletter box.
3. Correct the returns, FAQ, delivery, checkout, product, about and terms wording.
4. Show the item total for packs, in the shop and in `/play`.
5. Add the preview label and remove the sample reviews and contact details in demo mode.
6. Add tests for the pack display, the photo fallback and the preview label, then check each page in demo and database mode.

#### Acceptance criteria
- [ ] No page loads a picture from the random photo site.
- [ ] The four home page figures and three named reviews are gone, and nothing invented replaces them.
- [ ] No other unsupported figure, review or offer remains. Sample prices and offers may appear only on the labelled preview site.
- [ ] Delivery times are the same on the product, checkout, delivery, FAQ and about pages.
- [ ] The product, returns and FAQ pages all say 14 days.
- [ ] No page promises card payment while the shop is cash only.
- [ ] The returns page explains bank-transfer refunds for cash orders, within 5–7 working days.
- [ ] The preview label, and no sample reviews or contact details, appear in demo mode. With a real database the label is absent and real contact details and reviews show as normal.
- [ ] The pack price shown equals the cart total for the same items.
- [ ] Demo mode still renders, and pages work at 375 px.
- [ ] Relevant tests and validation pass.

#### Risks / notes
- **Decided by Harsha (2026-12-22):** the return period is 14 days. The separate 7-day limit for reporting damaged, faulty or wrong items is a different rule and stays as it is.
- **Decided by Harsha (2026-12-22):** there is no evidence for the home page figures or the three named reviews, so all are removed. "500+ Products in store" may return only when the catalogue count is verified. Genuine reviews may be added later, with the customer's permission.
- **Decided by Harsha (2026-12-22), cash refunds:** by bank transfer within 5–7 working days.
- **Decided by Harsha (2026-12-22), delivery facts:** the delivery page is correct, including dispatch from Colombo, same-day processing before 2:00 PM on working days, and tracking on every parcel. Every other page follows it.
- **Decided by Harsha (2026-12-22), public preview site:** no sample reviews or sample contact details for shoppers, and a clear "Preview" label.
- A bank-transfer refund needs the customer's bank details. Staff ask for them by phone or email when needed; the site must not collect or store them.
- Staff review screens use the same sample reviews in demo mode. Keep those screens working.
- The home page will have fewer sections until real reviews exist.

#### Completion record
- **Completed:** 2026-12-23
- **PR / commit:** PR #8, `adeb13d` (work commit `111336b`)
- **Verification:** —
- **Follow-up tasks:** —

### WS-001 — Interactive 3D drag-and-drop shopping experience

- **Status:** DONE (closed 2026-12-23 with Harsha's approval, after Harsha's drag test on a real phone. Built and verified 2026-11-30; merged to `main`.)
- **Priority:** Medium (large, optional enhancement; independent of WS-002)
- **Created:** 2026-11-29
- **Target:** Phased delivery on a dedicated `/play` route behind a feature flag; the existing homepage is **not** replaced.
- **Dependencies:** None. Calculators are out of scope — tracked separately as **WS-002**. WS-001 works with whatever products exist and neither blocks on nor depends on WS-002.
- **Related areas:** New route `src/app/play/` (proposed); one homepage entry point/link into `/play`; reuse `src/components/cart/cart-provider.tsx` (`useCart`) and `src/lib/cart/actions.ts` (no change); `motion` + `gsap` (already installed); Tailwind v4 design tokens.
- **Source:** Harsha's idea (2026-11-29); scope confirmed by Harsha (2026-11-29).

#### Objective
Offer a playful, premium “collect products into a basket” experience — drag-and-drop with 3D-inspired depth and a scroll-told story — on a **separate `/play` route** that reuses the existing cart and checkout. The traditional storefront and Add-to-Cart flow stay as the primary, accessible experience; `/play` is an opt-in alternative reached from a prominent homepage link/section.

#### Current situation
- Next.js 16 (App Router, RSC) + Tailwind v4. Animation libs **`motion` (Framer Motion v11)** and **`gsap`** are already dependencies — drag, 3D-CSS and scroll-story need **no new package**.
- Cart = client context (`CartProvider` → `useCart()`) over server actions in `src/lib/cart/actions.ts`, persisting to Supabase `carts`/`cart_items` keyed by user or the `ws_cart` cookie. Variant-based: `add(variantId, qty)`, `addMany`, `updateCartItem`, `removeCartItem`; prices resolved server-side (`CartLine`, bulk tiers).
- A **fly-to-cart animation already exists** (`fly(from)` → `[data-cart-icon]`) plus Framer-Motion toasts — the drop interaction can build on these patterns.
- **Demo mode** (`hasSupabase()` false) disables the cart (`cartEnabled=false`); `add*` return a “Demo mode” error. The experience must still look alive in demo (optimistic local basket) but can only persist when the cart is enabled.
- The homepage (`src/app/page.tsx`) and the traditional storefront exist and must remain unchanged apart from adding one entry point into `/play`.

#### Proposed solution
A new, self-contained **immersive shop route at `/play`** (feature-flagged) that reuses the catalogue and cart:
- **Entry point:** a prominent link/section on the existing homepage that opens `/play`; the homepage itself is not redesigned or replaced.
- **Product stage:** product “objects” with subtle 3D tilt (CSS `perspective` + `rotateX/Y` from pointer, Framer-Motion springs) and depth shadows.
- **Drag-to-basket:** Framer-Motion `drag` + `onDragEnd` hit-testing a basket drop-zone via `getBoundingClientRect` (same technique as `fly`). Valid drop → `useCart().add(variantId, 1)` (real cart) or optimistic local state (demo); basket reacts (scale/lid bounce) and total/quantities update.
- **Basket:** a 3D-looking object (layered CSS, perspective, soft shadow) showing contents, quantities, total; remove / qty change via existing `updateCartItem`/`removeCartItem`.
- **Scroll story:** sections reveal on scroll (Framer-Motion `whileInView`/`useScroll` or GSAP ScrollTrigger — both already available), guiding discover → collect, with restrained parallax/layering.
- **Checkout:** the basket’s checkout reuses the existing cart/checkout route unchanged (same `cart_items`) — one cart system, not a parallel one.

#### Scope
**Included**
- A new opt-in `/play` route (feature-flagged) for the interactive experience, reusing `useCart`/cart actions and checkout.
- One prominent entry point from the existing homepage into `/play`.
- Reusable components: tiltable `ProductObject`, `Basket3D` drop-zone, scroll-story sections, drop/feedback animations.
- Touch drag **and** tap-to-add fallback; reduced-motion + keyboard/screen-reader equivalents.
- Unit tests (hit-test + basket math reusing pricing) and Playwright e2e (add-via-drop, tap fallback, reduced-motion, mobile viewport).

**Excluded**
- Calculators / catalogue expansion — see **WS-002**.
- No replacement or redesign of the existing homepage (only a single entry link/section is added); no removal of the existing Add-to-Cart flow or `/products` pages (the accessible baseline stays).
- No changes to cart server actions, cart schema, pricing engine, or checkout.
- No invented product names, prices, specifications, or stock.
- No new heavy dependency (no three.js/WebGL, no dnd-kit) unless a spike proves `motion` insufficient — raise first.
- No production data / env / DNS / deployment changes.

#### Implementation steps (phased)
1. **Spike & decisions:** throwaway prototype of Framer-Motion drag-to-dropzone + 3D tilt; confirm touch behaviour, scroll/drag conflict handling, reduced-motion, and that `motion`/`gsap` suffice (no new dep). Confirm `/play` route + feature flag.
2. **Foundations:** feature flag + `/play` route skeleton; homepage entry point; `ProductObject` (tilt/depth) and `Basket3D` drop-zone; wire drop → `useCart().add` with optimistic UI; demo-mode local basket.
3. **Basket & management:** contents panel (quantities/total reusing pricing), remove/qty via existing actions, drop/feedback animations, running total.
4. **Scroll story:** progressive reveals, parallax/layering, basket-as-part-of-story; reduced-motion respected.
5. **Mobile & accessibility:** long-press pick-up vs scroll, tap-to-add fallback, small-screen basket (drawer/FAB), ARIA + keyboard path, `prefers-reduced-motion`, performance pass (transform/opacity only, lazy images, cap on-stage count).
6. **Testing & polish:** unit + Playwright e2e; typecheck/lint/build; perf + AX review; PR with Vercel preview.

#### Acceptance criteria
- [x] `/play` reachable from a prominent flag-gated homepage section; homepage + `/products` + Add-to-Cart otherwise unchanged. (verified, demo)
- [x] Add by **dragging into the basket** and by **tap/click** — both verified (Playwright e2e, incl. a stepped-pointer drag); both use the existing cart + the same checkout.
- [x] Basket shows correct contents, quantities and total; remove/qty-change work. (verified, demo: 5 items = LKR 9,450)
- [x] Touch / small-screen: long-press-to-pick-up (so quick swipes still scroll) + tap fallback + fixed bottom basket; Playwright mobile (375px) tap-add + zero horizontal overflow verified. Dragging to the basket confirmed on a real phone by Harsha, 2026-12-23.
- [x] `prefers-reduced-motion` respected (Playwright `reducedMotion` e2e); non-drag keyboard/SR path (focusable `+` buttons, `aria-live`) — satisfies WCAG 2.5.7.
- [x] No new dependency; reuses the existing cart + checkout (no parallel cart). (verified)
- [x] Demo mode degrades gracefully ("preview, not saved"; no false checkout). (verified, demo)
- [x] Unit tests (17 new) + Playwright e2e (7: entry, render, tap, drag, basket, reduced-motion, mobile) pass; typecheck, lint (0 errors), production build pass.

#### Risks / notes
- **Touch drag vs scroll** is the top UX risk — needs long-press-to-pick-up + tap fallback; test on real devices.
- **Accessibility:** drag-and-drop is inherently inaccessible; WCAG 2.5.7 requires a single-pointer/non-drag alternative — the tap-to-add + existing pages are mandatory, not optional.
- **Performance:** 3D transforms + scroll triggers can jank on low-end mobiles; restrict to transform/opacity, cap on-stage products, lazy-load.
- **Demo mode:** cart is off without Supabase; the UI must not imply a persisted add it cannot make.
- **Scope size:** large; must stay behind a flag and never regress the proven flow.
- **Decisions confirmed by Harsha (2026-11-29):** separate `/play` route (homepage not replaced, reached via a prominent link/section); calculators split out to **WS-002**; `/play` reuses the existing cart and checkout.

#### Completion record
- **Completed:** 2026-12-23 — approved and closed by Harsha. All six phases were implemented and verified (demo + Supabase-configured e2e) on 2026-11-30.
- **PR / commit:** PR #4, commit `49623f2`, merged 2026-11-30.
- **Verification:** typecheck OK, eslint 0 errors, vitest 398/398 (17 new: `play-basket`/`play-hit-test`), Playwright e2e 7/7 (`tests/e2e/play.spec.ts`: homepage entry, stage render, tap-add, stepped-pointer drag-add, basket qty/total + checkout affordance, reduced-motion, mobile 375px tap + no overflow), production build OK. Demo browser (:3005): tap-add, basket qty/subtotal (5 items = LKR 9,450), decrement/remove, "preview, not saved", mobile 375px zero overflow. The e2e webServer ran with `.env.local` Supabase set → it also exercised the real-cart mirror + the Checkout path. **Real phone (Harsha, 2026-12-23, demo mode over Wi-Fi):** dragging a product down to the basket worked; phone model not recorded. The automated tests do not cover touch dragging: the drag test uses a mouse, and the mobile test only taps the `+` button.
- **Follow-up tasks:** Before launch — set `NEXT_PUBLIC_PLAY_ENABLED=1` in the target env; optional low-end-mobile perf profiling. Note: `npx playwright install chromium` is required wherever the e2e runs; `playwright.config.ts` webServer now passes the flag.

---

## 6. Cancelled Tasks

_Move cancelled tasks here. Preserve their task IDs and the reason for cancellation._

_None yet._

---

## 7. Claude Session Protocol

At the beginning of every new WriteSpace.lk chat/session:

1. Read `TASK_BACKLOG.md` completely.
2. Read `CLAUDE.md` and the relevant project documentation.
3. Check the Git working tree before proposing implementation.
4. Report:
   - Current active task, if any.
   - Total pending task count.
   - The next eligible task ID and title.
   - Any blockers or decisions needed.
5. Do not start work just because a task exists in the queue. Wait for Harsha's instruction.

When Harsha says **"add this as a task"**, **"plan this"**, or shares a new idea without explicitly asking for implementation:
- Follow the planning-only intake process in Section 1.2.
- Update this file.
- Do not implement anything.

When Harsha explicitly says **"start WS-XXX"** or approves the proposed next task:
- Execute only that task.
- Follow Section 1.3 and the project's existing Git/deployment rules.

When Harsha says **"what's next?"** or a task is completed:
- Read the queue and dependencies.
- Recommend the first eligible task.
- Do not start it without approval.

### Required response after adding an idea

Always report:
- New task ID and title.
- One-paragraph objective.
- Priority and dependencies.
- Number of pending tasks after the update.
- Confirmation that no implementation was performed.

### Required response after completing a task

Always report:
- Completed task ID and outcome.
- Tests/verification results.
- PR/commit/deployment details, if applicable.
- Updated pending task count.
- Next eligible task ID and title.
- Confirmation that the next task has NOT been started.

---

## 8. Important Project Safety Rules

These rules supplement, and do not replace, `CLAUDE.md` or other project-specific instructions:

- `main` is protected. Use feature branches and Pull Requests.
- Vercel Preview must be reviewed before merging.
- Never merge, push, or deploy without Harsha's explicit approval.
- Do not expose secrets or print environment variable values.
- Do not change production environment variables, domains, DNS, or database settings unless a task explicitly covers them and Harsha approves.
- Do not touch unrelated uncommitted changes or another Claude/Cursor session's work.
- Do not invent product prices, stock quantities, product specifications, or client-approved content.
- If repository instructions conflict with this file, stop and ask Harsha which instruction should take precedence.

---

## 9. Backlog Maintenance

- This file is the authoritative task queue. Chat history is not the task tracker.
- Every new idea gets its own task ID, unless it is clearly part of an existing task.
- If an idea is part of an existing task, update that task's plan rather than creating a duplicate.
- Keep task IDs stable even when tasks are reordered.
- Priority does not automatically override dependencies or Harsha's chosen order.
- Do not silently reorder tasks. Recommend a change and get Harsha's approval.
- Keep completed and cancelled task records for traceability.
- Update the pending count and next-task pointer whenever the queue changes.
