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

**Total task IDs created:** 2  
**Pending tasks:** 2  
**Current active task:** WS-001 — Interactive 3D drag-and-drop shopping experience (REVIEW — feature-complete, verified, uncommitted)  
**Next task:** WS-002 — Calculator catalogue expansion (PLANNED; blocked on client-supplied calculator data)

> Add new tasks below in sequential order: `WS-001`, `WS-002`, `WS-003`, etc. Never reuse an ID, including for cancelled tasks.

### Pending Task Queue

### WS-001 — Interactive 3D drag-and-drop shopping experience

- **Status:** REVIEW (all six phases implemented and verified 2026-11-30 — unit + Playwright e2e + typecheck/lint/build pass; uncommitted, awaiting Harsha's review/commit. A real-device touch pass is still advisable.)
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
- [x] Touch / small-screen: long-press-to-pick-up (so quick swipes still scroll) + tap fallback + fixed bottom basket; Playwright mobile (375px) tap-add + zero horizontal overflow verified. Real-device long-press feel still worth a manual check.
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
- **Completed:** 2026-11-30 — all six phases implemented; feature-complete and verified (demo + Supabase-configured e2e). Awaiting review/commit.
- **PR / commit:** Uncommitted (awaiting approval).
- **Verification:** typecheck OK, eslint 0 errors, vitest 398/398 (17 new: `play-basket`/`play-hit-test`), Playwright e2e 7/7 (`tests/e2e/play.spec.ts`: homepage entry, stage render, tap-add, stepped-pointer drag-add, basket qty/total + checkout affordance, reduced-motion, mobile 375px tap + no overflow), production build OK. Demo browser (:3005): tap-add, basket qty/subtotal (5 items = LKR 9,450), decrement/remove, "preview, not saved", mobile 375px zero overflow. The e2e webServer ran with `.env.local` Supabase set → it also exercised the real-cart mirror + the Checkout path. **Not hardware-tested:** real-device long-press-vs-scroll feel.
- **Follow-up tasks:** Before launch — set `NEXT_PUBLIC_PLAY_ENABLED=1` in the target env; do a real-device touch pass; optional low-end-mobile perf profiling. Note: `npx playwright install chromium` is required wherever the e2e runs; `playwright.config.ts` webServer now passes the flag.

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

_None yet._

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
