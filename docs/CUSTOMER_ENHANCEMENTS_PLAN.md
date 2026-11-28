# WriteSpace.lk — Customer Enhancements Plan

> Drafted 2026-11-25. Scope chosen by owner: **search & discovery, easier login, engagement**
> (self-service cancel/returns/invoices deferred). Ordered **back-to-school first** (ship
> CUST-01–04 before January). One task per conversation; stop after each and await approval.
> Conventions (minor-unit money, demo mode, 3 schema copies, middleware + `requirePerm` + RLS,
> audit every admin write) apply to every task.

## Already built (don't redo)
Search overlay with live hits + recent searches (`search-box.tsx`, `searchProducts`), related
products (`getRelatedProducts`), reviews (text, approved by admin), wishlist, reorder, coupons,
loyalty, guest checkout (`orders.customer_id` null), tracking, quotes, book list, si/ta UI.

## Task list

| ID | Feature | Why | Depends | Size | Status |
|---|---|---|---|---|---|
| CUST-01 | **Search quality** — `pg_trgm` typo tolerance + `search_synonyms` table (e.g. "exercise book"→notebook, common si/ta terms), log zero-result terms; admin page lists top zero-result terms and edits synonyms | Parents search in their own words; zero results = lost sale | — | M | ☑ |
| CUST-02 | **Recently viewed** — client-side (localStorage, try/catch) strip on PDP, cart and home; max 12, no schema | Cheap return path to considered items | — | S | ☑ |
| CUST-03 | **Frequently bought together** — co-purchase counts from paid/delivered `order_items` (SQL view/RPC, cached), PDP block with "add all to cart"; falls back to `getRelatedProducts`; demo fixtures | Higher order value in school-list season | — | M | ☑ |
| CUST-04 | **Guest → account** — confirmation page offers "save your details" (email prefilled, set password); on verified sign-up, attach guest orders with the same verified email | Turns January one-off buyers into repeat customers | — | M | ☑ |
| CUST-05 | **Google sign-in** — Supabase OAuth, `/auth/callback` route, create/link `customers` row, buttons on login/register/checkout | Fewer abandoned sign-ups | — | M | ☑ |
| CUST-06 | **Phone OTP login** — Supabase phone auth via an SMS provider; +94 number validation; link phone to existing account | Many SL shoppers prefer phone to email | 05 (shared callback/linking code) | M | ☐ |
| CUST-07 | **Review photos + helpful votes** — Storage bucket + `review_media` (≤3 images, size/type limits), `review_votes` (one per customer), sort by helpful; photos moderated with the review in admin; "verified buyer" kept | Trust on PDP | — | M | ☑ |
| CUST-08 | **Notification preferences** — account page toggles: marketing email, abandoned-cart, back-in-stock, order-update channel; existing senders (NEXT-005/006) honour them; unsubscribe link maps to the same flags. WhatsApp **sending** out of scope (preference stored only) | Consent + fewer unsubscribes | — | S | ☑ |
| CUST-09 | **Referral credit** — split 09a schema + codes + rules ☐ · 09b share link/page in account, capture code at sign-up ☐ · 09c reward both sides as loyalty points on referee's first delivered order, reversal on refund, admin view + adjust (audited), abuse checks (self-referral, same phone/address) ☐ | Low-cost acquisition via parents' groups | loyalty (NEXT-008 ☑) | L | ☐ |

Size: S ≈ one sitting, M ≈ 1–2, L ≈ 3+ (split before starting).

## Recommended order
01 → 02 → 03 → 04 (before January) → 05 → 06 → 07 → 08 → 09.

## Open decisions (owner input before the task starts)
- **01:** ~~Initial synonym list.~~ Done 2026-11-25: 25 starter synonyms (Singlish + si/ta) seeded in `0024_search.sql`; owner/native speaker to review wording (editable at `/admin/search`).
- **03:** ~~Min co-purchase count; hide out-of-stock?~~ Decided 2026-11-25: ≥ 3 distinct paid/delivered orders; out-of-stock items hidden.
- **05:** Google Cloud OAuth client — **not created yet** (2026-11-25); built gated behind `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`. Redirect URLs decided: local `http://127.0.0.1:3000` / `http://localhost:3000`, production `https://writespace.lk` + `https://www.writespace.lk` (each `/auth/callback`, allowed as `/**` in Supabase).
- **06:** SMS provider and budget (Supabase supports Twilio/MessageBird/Vonage; a local gateway such as Notify.lk needs a custom hook). Blocks 06.
- **07:** ~~Max photos per review; separate approval?~~ Decided 2026-11-27: ≤ 3 images per review (JPEG/PNG/WebP, ≤ 5 MB each); photos moderated together with the review (no separate approval).
- **09:** Reward amounts (e.g. referrer 250 pts, referee 250 pts on first delivered order ≥ LKR 2,000), monthly cap per referrer.

## Definition of done (every task)
Typecheck + unit tests + build pass; new schema as a new migration (`0024_…` onward) mirrored in
`setup.sql`/`seed.sql`; demo-mode path works; admin writes audited; checked against local
Supabase and in the browser (mobile width too); `PROGRESS.md` updated; committed after approval.

## Task notes

### CUST-01 — Search quality ☑ (2026-11-25)
- Schema `0024_search.sql`: `search_synonyms` (public read, `products:write` edits), `search_misses`
  (admin-only; written via `log_search_miss()` security-definer RPC, capped at 5,000 terms),
  `search_products_fuzzy()` (substring or pg_trgm `word_similarity` ≥ 0.45 on name/brand).
- `searchProducts` (`src/lib/catalog/queries.ts`): term + synonym variants → full-text (OR-ed),
  topped up with fuzzy matches (also catches plurals the `simple` config doesn't stem). `/products?q=`
  now uses it, ranks by relevance, paginates in JS (≤ 200 matches); logs a miss on page 1 only.
  The live overlay doesn't log (it searches each keystroke).
- Pure helpers + demo-mode ranking: `src/lib/search/expand.ts`. Admin: `/admin/search`.

### CUST-02 — Recently viewed ☑ (2026-11-25)
- `src/lib/catalog/recently-viewed.ts`: pure helpers (`pushRecent` newest-first, de-duped, max 12;
  tolerant `parseRecent`; `readRecent`/`writeRecent` never throw). Key `ws_recently_viewed`.
- `src/components/store/recently-viewed.tsx`: `TrackRecentlyViewed` (PDP) + `RecentlyViewedStrip`
  (PDP excluding the current product, home after "Back to school", compact in the cart drawer, which
  closes on click). Reads storage after mount only (no hydration mismatch); syncs same tab via a
  window event and other tabs via `storage`. Hidden when empty; "Clear" empties it.
- Stores a display snapshot (name, slug, price, image) refreshed on each PDP visit, so a price shown
  can be stale until the product is revisited; links always open the live PDP. No server calls.
- i18n keys `recent.title`, `recent.clear` (si/ta machine-drafted → 010d review).

### CUST-03 — Frequently bought together ☑ (2026-11-25)
- Schema `0025_frequently_bought.sql`: `frequently_bought_together(pid, min_count=3, lim)` — security-definer
  RPC counting distinct `paid/fulfilled/shipped/delivered` orders that contain both products (published only),
  aggregates only (anon may call; `order_items` stays RLS-locked) + index `order_items(variant_id)`.
  `seed.sql` adds 15 sample orders `WS-SEED-FBT-*` (idempotent); **not** in `setup.sql` so production
  revenue/admin stats aren't polluted (setup.sql mirrors the schema only).
- Pure helpers `src/lib/catalog/frequently-bought.ts` (`coPurchaseCounts` mirrors the SQL, `defaultVariant`,
  `pickCompanions`: co-purchases in stock, else related; max 3; current product never repeated).
  Server `frequently-bought-queries.ts`: ranked ids cached 1 h via `unstable_cache` (tag `fbt`; no cookies
  — admin client); stock/price come from the live product fetch (PDP revalidate 60 s). Demo mode uses
  `demoOrderBaskets` in `src/lib/demo/data.ts` (kept apart from `demoOrders`).
- PDP block `src/components/store/frequently-bought.tsx`: current product + companions with checkboxes
  (all ticked), running total, "Add all / Add N to cart" via `BundleAdd` → `cart.addMany` (stock-clamped).
  Title "Frequently bought together", or "Complete the set" when falling back to related products.
  Hidden when there are no in-stock companions or the current product is sold out. Companions are removed
  from the "You might also like" grid. Uses each product's first in-stock variant (not the variant picked in
  `PdpBuy`). i18n keys `fbt.*` (si/ta machine-drafted → 010d review).

### CUST-04 — Guest → account ☑ (2026-11-25)
- Schema `0026_guest_orders.sql`: `attach_guest_orders(uid)` (security definer, not callable by clients) sets
  `customer_id` on orders with `customer_id is null` and the same email (case-insensitive) **only if**
  `auth.users.email_confirmed_at` is set; if the customer has no saved address it also saves the latest attached
  delivery address as default "Home" (and fills `customers.phone`). Trigger `on_auth_user_verified` on
  `auth.users` (insert, or update of `email_confirmed_at`/`email`) runs it — so it works from `/register` too and
  doesn't need an auth callback route. `claim_guest_orders()` (authenticated only) is called after sign-in
  (best effort) for guest orders placed later while signed out. Partial index `orders(lower(email))` for guests.
  `seed.sql` adds guest order `WS-SEED-GUEST-01` for `guest-claim@example.com` (local only, not in `setup.sql`).
- Confirmation page (`/checkout/confirmation/[orderId]`): `SaveDetails` card for signed-out shoppers on unlinked
  orders — email is the order's (read-only, taken server-side, never from the client), set password →
  `saveGuestDetails` (`src/lib/auth/guest-actions.ts`) → `supabase.auth.signUp` (full name from the shipping
  address; `emailRedirectTo` `/login?verified=1`). Outcomes (`signUpOutcome` in `guest-account.ts`): signed in
  (confirmations off) → `?account=created` banner; verify → "check your inbox"; existing account → sign-in link.
- **Launch requirement:** keep Supabase "Confirm email" ON in production. With it off (local config), every
  sign-up counts as verified, so whoever registers an address gets its guest orders.
- Limits: loyalty points aren't awarded retroactively for attached orders; strings English-only (page wasn't i18n'd).

### CUST-05 — Google sign-in ☑ (2026-11-25; verified 2026-11-26)
- **No schema change (no 0027):** `handle_new_user` already creates `customers` (name from Google's
  `full_name`); Google emails are verified, so CUST-04's `on_auth_user_verified` attaches guest orders.
  An existing email/password account with the same verified email gets the Google identity linked by
  Supabase (same user id → same `customers` row).
- `src/lib/auth/oauth.ts` (pure): `safeNextPath` (same-site paths only — blocks `//host`, `\`, absolute
  URLs, control chars), `isGoogleAuthEnabled`, `oauthCallbackUrl`, `nameFromMetadata`.
- `GoogleButton` (`src/components/auth/google-button.tsx`): browser PKCE `signInWithOAuth`, renders nothing
  unless `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=1` and Supabase is configured (so never in demo mode). On
  `/login`, `/register` (with "or with email" divider) and a signed-out strip on `/checkout` (`next=/checkout`).
- `/auth/callback` (`src/app/auth/callback/route.ts`): `exchangeCodeForSession` → fill a missing
  `customers.full_name` → `claim_guest_orders()` → `adoptGuestCart` → redirect to safe `next`. Any failure →
  `/login?error=oauth` (keeps `next`) with an alert.
- Found while wiring checkout: signing in never carried the signed-out cart over (email sign-in too), so a
  sign-in from checkout came back to an empty cart. `adoptGuestCart` (`src/lib/cart/adopt.ts`, server-only,
  not an action) now runs after Google **and** email sign-in: no account cart → the guest cart becomes it;
  otherwise lines are folded in (`planCartMerge`, larger quantity wins) and the guest cart is deleted.
  Stock is reserved on orders, not carts, so this is safe.
- Config: `supabase/config.toml` `[auth.external.google]` (disabled; env client id/secret;
  `skip_nonce_check` for local) + redirect globs; `.env.example` documents the three vars.
- **Owner setup:** Google Cloud → OAuth client (Web) with authorized redirect URI
  `https://<project>.supabase.co/auth/v1/callback` (local `http://127.0.0.1:54321/auth/v1/callback`) →
  Supabase dashboard Auth → Providers → Google (ID + secret) → URL configuration: add
  `https://writespace.lk/**`, `https://www.writespace.lk/**` → app env `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=1`.
- **Verified 2026-11-26 on local Supabase:** a real PKCE magic link (Mailpit) through `/auth/callback?next=/checkout`
  → 307 to `/checkout`, session cookie set, verifier + `ws_cart` cookies cleared. New user: `customers` row created
  with the name; guest cart became the account cart. Returning user: missing `full_name` refilled from metadata, a guest
  order (mixed-case email) claimed by `claim_guest_orders()`, guest cart merged (qty 2 vs 5 → 5, new line added) and
  deleted. Bad/missing code, provider `error`, and `next=//evil.example` → `/login?error=oauth` (unsafe `next` dropped),
  alert shown. Signed-out `/checkout` shows the strip (Google button + `sign in with email` → `/login?next=/checkout`);
  email sign-in from it returns to checkout with the guest cart adopted.
- **Not verified:** the Google consent hop itself — needs the owner's OAuth client (setup above). It ends in the same
  callback.

### CUST-08 — Notification preferences ☑ (2026-11-26)
- Schema `0027_notification_prefs.sql` (mirrored in `setup.sql`; no seed data needed): `customers.marketing_email_opt_in`
  (default **false** — consent), `back_in_stock_opt_out` (false), `order_updates_channel` `'email' | 'whatsapp'`.
  Cart reminders keep `cart_reminders_opt_out` (0017). Customers write their own row via the existing `cust_self_update` RLS.
- Rules (pure, tested): `src/lib/account/notification-prefs.ts` — row ↔ toggles mapping, zod schemas, WhatsApp needs a
  saved profile phone, `allowedAlerts` (drops alerts of opted-out accounts by `customer_id` or same email, case-insensitive).
- UI: "Notifications" section on `/account/profile` (`NotificationPrefsForm`); `/unsubscribe` (signed link, same HMAC
  token as before, so old links still work) now shows the same three email toggles + "Unsubscribe from all" (never the
  order channel). Both writes audited (`customer.notification_prefs`, `customer.email_prefs_via_link`, before/after).
- Senders: cart-reminder cron already honoured its flag (link text now "…change email preferences"). Back-in-stock
  (`notifyBackInStock`) skips opted-out accounts (their alerts stay pending, so re-enabling resumes them) and adds an
  email-preferences link + `List-Unsubscribe` for alerts tied to an account; signed-in opted-out shoppers asking for a new
  alert are told to turn the emails back on. **No marketing sender exists yet** (newsletter is a no-op) — any future one
  must filter `marketing_email_opt_in = true`. Order emails are transactional and always sent; WhatsApp stored only.
- **Verified 2026-11-26 on local Supabase:** `0027` applied (defaults false/false/'email'). `/account/profile`: WhatsApp
  without a phone refused (no write); marketing on + back-in-stock off saved, one `customer.notification_prefs` audit row
  (before/after). `/unsubscribe` signed link shows the saved values; a single change and "Unsubscribe from all" each saved
  with a `customer.email_prefs_via_link` row; order channel untouched. `notifyBackInStock` with 3 pending alerts: the one
  tied to the opted-out account and the one with its email in another case stayed pending; only the guest alert sent.
- Found in passing (not changed): `cust_self_update` lets a customer update any column of their own row, including
  `is_blocked`; worth a column guard (trigger or column grants) as its own task.

### CUST-07 — Review photos + helpful votes ☑ (2026-11-27)
- Schema `0029_review_media_votes.sql` (mirrored at the end of `setup.sql`; no seed rows — reviews need auth users):
  `reviews.helpful_count`; `review_media` (≤ 3 per review via `position` 0–2 + unique, JPEG/PNG/WebP, ≤ 5 MB; read only
  when the review is approved, or by staff); `review_votes` (PK review+customer; insert only your own vote, only on
  approved reviews by someone else; delete own); trigger keeps `helpful_count` in step. Guard trigger stops a customer
  self-approving or editing `helpful_count`/`product_id`/`customer_id` through `rev_update_own`.
- Storage: **private** `review-media` bucket (5 MB, image types enforced by Storage). Photos are shown only as 1-hour signed
  URLs, so pending/hidden reviews' photos are never public. Upload: `submitReview` creates the review and returns signed
  upload URLs; the browser uploads straight to Storage (avoids Vercel's 4.5 MB body limit); `finalizeReviewPhotos`
  (author, pending review, ≤ 1 h old) checks magic bytes + size, deletes anything else, records `review_media` rows.
- PDP (`reviews-section.tsx`): photo picker with previews (client check = same rules, `src/lib/reviews/media.ts`),
  thumbnails on reviews, "Helpful (n)" toggle (own review shows the count only), sort "Most helpful" (default) / "Newest".
- Admin `/admin/reviews`: thumbnails + helpful count; approve/hide moderate the photos with the review; delete also removes
  the Storage files (incl. never-finalised uploads). Audit rows carry the photo count. Demo mode: fixtures with helpful
  counts and photos (`public/images`), votes/submits show the demo message, admin writes return `DEMO_MESSAGE`.
- Gotcha: `review_votes` adds a second reviews↔customers path, so embeds must name `customers!reviews_customer_id_fkey`.
- **Verified 2026-11-27 on local Supabase:** SQL — slot 3 / > 5 MB / gif rejected; anon can't see pending-review media;
  author self-approve and `helpful_count` edits ignored; vote counter +1/−1; duplicate, own-review, pending-review and
  impersonated votes refused. Browser — 2 real JPEGs + 1 fake "JPEG" submitted: 2 stored, fake removed, message "1 photo
  couldn’t be attached"; public URL to the bucket → 400; review hidden on PDP until staff approved it (audit
  `{photos: 2}`); second customer's Helpful → 1 (persists after reload) → 0; delete removed review, media rows and both
  files (audit `{photos: 2}`). Demo (:3002): sort + photos + demo vote message. 375 px: PDP and admin, no horizontal scroll.
- Not covered: orphaned uploads when the browser stops between upload and finalise stay in the bucket until the review is
  deleted; HEIC (iPhone default) is refused — iOS Safari usually converts to JPEG on upload, not checked on a device.
