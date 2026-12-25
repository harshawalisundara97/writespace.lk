# 07 — Security and Integration Gaps

Evidence labels, priorities and code version are explained in [document 01](01_SUMMARY_AND_CURRENT_STATE.md).

| ID | Feature | Status | Priority | Related |
|---|---|---|---|---|
| [GAP-063](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-063) | Real email delivery | BLOCKED | P0 | WS-005 |
| [GAP-064](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-064) | Email failure handling | BROKEN | P1 | New |
| [GAP-065](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-065) | Password reset | BROKEN | P1 | T08, BUG-04, AUD-09 |
| [GAP-066](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-066) | Redirect after sign-in | BROKEN | P1 | T15, SEC-06, AUD-09 |
| [GAP-067](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-067) | Sign-up messages | PARTIAL | P2 | New |
| [GAP-068](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-068) | Request limits | MISSING | P1 | T16, SEC-07, AUD-10 |
| [GAP-069](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-069) | Security headers | MISSING | P1 | T20, SEC-10, AUD-12 |
| [GAP-070](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-070) | Missing database keys | BROKEN | P1 | T21, SEC-13, AUD-12 |
| [GAP-071](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-071) | Error alerts and visitor figures | MISSING | P1 | T23, proposed WS-008, WS-021 |
| [GAP-072](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-072) | Product image upload | PARTIAL | P2 | T19, SEC-09, AUD-12 |
| [GAP-073](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-073) | Product export | PARTIAL | P2 | New |
| [GAP-074](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-074) | PayHere chargebacks | PARTIAL | P2 | BUG-14, AUD-14 |
| [GAP-075](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-075) | Google sign-in | UNVERIFIED | P2 | TASK list |
| [GAP-076](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-076) | Package security | UNVERIFIED | P2 | New |
| [GAP-077](07_SECURITY_AND_INTEGRATION_GAPS.md#gap-077) | Job secret and email preview | PARTIAL | P3 | T36, SEC-14 |

## Details

### GAP-063

**Real email delivery** · BLOCKED · P0 · fix before: cash opening

- **Problem:** Resend has never been run; it needs a key and a verified domain.
- **Evidence:** `PROGRESS.md`; `.env.example`
- **Business impact:** No proof that customers get confirmations.
- **Solution:** Set up and send each email type.
- **Acceptance criteria:** Each type arrives in a real inbox.
- **Dependencies:** Owner: Resend and domain
- **Related IDs:** WS-005

### GAP-064

**Email failure handling** · BROKEN · P1 · fix before: cash opening

- **Problem:** Order and enquiry emails ignore the error Resend returns. With no key, stock alerts and cart reminders count as sent.
- **Evidence:** Read: `src/lib/email/order.ts:105`, `src/lib/email/enquiry.ts:78-79`, `src/lib/email/marketing.ts:57-60`; `node_modules/resend/dist/index.js:554-580`
- **Business impact:** Lost emails are invisible, and stock alerts are used up.
- **Solution:** Check the result, log failures and retry.
- **Acceptance criteria:** A refused email is recorded and an alert stays waiting.
- **Dependencies:** None
- **Related IDs:** New

### GAP-065

**Password reset** · BROKEN · P1 · fix before: advertising

- **Problem:** The link leads to sign-in; no page sets a new password.
- **Evidence:** Read: `src/lib/auth/actions.ts:57`
- **Business impact:** Customers and staff are locked out.
- **Solution:** Add the new-password page.
- **Acceptance criteria:** A user can reset and sign in.
- **Dependencies:** GAP-063
- **Related IDs:** T08, BUG-04, AUD-09

### GAP-066

**Redirect after sign-in** · BROKEN · P1 · fix before: advertising

- **Problem:** The `next` value is followed without the existing safety check.
- **Evidence:** Read: `src/components/auth/auth-form.tsx:26`
- **Business impact:** Fake sites can use a trusted link.
- **Solution:** Use `safeNextPath`.
- **Acceptance criteria:** `next=https://other.site` stays on this site.
- **Dependencies:** None
- **Related IDs:** T15, SEC-06, AUD-09

### GAP-067

**Sign-up messages** · PARTIAL · P2 · fix before: later

- **Problem:** After registering, customers are not told to confirm their email; `next` is lost and raw errors are shown.
- **Evidence:** Read: `src/components/auth/auth-form.tsx:26-50`
- **Business impact:** Failed first sign-ins.
- **Solution:** Say "check your email" and keep the destination.
- **Acceptance criteria:** A new user reaches their page after confirming.
- **Dependencies:** GAP-063
- **Related IDs:** New

### GAP-068

**Request limits** · MISSING · P1 · fix before: advertising

- **Problem:** None on sign-in, contact, tracking, quotes, stock alerts, list matching or checkout. One list can run up to 400 searches.
- **Evidence:** Read: no limiter in `src/`; `src/lib/booklist/actions.ts:51`
- **Business impact:** Email abuse, order-number guessing, database overload.
- **Solution:** Limit by visitor and email.
- **Acceptance criteria:** The request over the limit gets a polite refusal.
- **Dependencies:** None
- **Related IDs:** T16, SEC-07, AUD-10

### GAP-069

**Security headers** · MISSING · P1 · fix before: advertising

- **Problem:** Only HTTPS enforcement is present.
- **Evidence:** Live 24 Dec: headers of `/`; `next.config.ts`
- **Business impact:** Admin and checkout can be framed by another site.
- **Solution:** Add frame, content-type, referrer and content rules.
- **Acceptance criteria:** A header check passes and checkout still works.
- **Dependencies:** None
- **Related IDs:** T20, SEC-10, AUD-12

### GAP-070

**Missing database keys** · BROKEN · P1 · fix before: cash opening

- **Problem:** Admin opens to anyone with sample data. The demo does this on purpose.
- **Evidence:** Live 24 Dec: `/admin` returned 200. Read: `src/lib/auth/guards.ts:17`
- **Business impact:** A set-up slip opens the admin and shows a fake shop.
- **Solution:** Require an explicit demo switch.
- **Acceptance criteria:** Production without keys stops with a clear message.
- **Dependencies:** None
- **Related IDs:** T21, SEC-13, AUD-12

### GAP-071

**Error alerts and visitor figures** · MISSING · P1 · fix before: advertising

- **Problem:** No tool is installed.
- **Evidence:** Read: `package.json`
- **Business impact:** Failures go unnoticed; no sales funnel data.
- **Solution:** Add error alerts first, then analytics.
- **Acceptance criteria:** A forced error reaches staff.
- **Dependencies:** Owner: provider
- **Related IDs:** T23, proposed WS-008, WS-021

### GAP-072

**Product image upload** · PARTIAL · P2 · fix before: later

- **Problem:** Trusts the browser's file type. Review photos are checked properly.
- **Evidence:** Read: `src/lib/admin/product-actions.ts:96-109`
- **Business impact:** Unsafe files could be stored.
- **Solution:** Reuse the review-photo check.
- **Acceptance criteria:** A renamed non-image is refused.
- **Dependencies:** None
- **Related IDs:** T19, SEC-09, AUD-12

### GAP-073

**Product export** · PARTIAL · P2 · fix before: later

- **Problem:** Lacks the spreadsheet-formula protection used in reports.
- **Evidence:** Read: `src/app/api/admin/products/export/route.ts`
- **Business impact:** Harmful cell content could run in a spreadsheet.
- **Solution:** Reuse the report guard.
- **Acceptance criteria:** A name starting with "=" exports as text.
- **Dependencies:** None
- **Related IDs:** New

### GAP-074

**PayHere chargebacks** · PARTIAL · P2 · fix before: online payment

- **Problem:** Only logged.
- **Evidence:** Read: `src/app/api/webhooks/payhere/route.ts`
- **Business impact:** A reversed payment is missed.
- **Solution:** Flag the order and alert staff.
- **Acceptance criteria:** A test chargeback shows on the order.
- **Dependencies:** GAP-029
- **Related IDs:** BUG-14, AUD-14

### GAP-075

**Google sign-in** · UNVERIFIED · P2 · fix before: later

- **Problem:** Not run with real Google settings.
- **Evidence:** Unit tests only
- **Business impact:** May fail for customers.
- **Solution:** Test it or leave it hidden.
- **Acceptance criteria:** Sign-in works and the cart is kept.
- **Dependencies:** Owner: Google keys
- **Related IDs:** TASK list

### GAP-076

**Package security** · UNVERIFIED · P2 · fix before: later

- **Problem:** The package check failed because the registry refused the request.
- **Evidence:** Run 24 Dec: `npm audit` returned 405
- **Business impact:** Known weaknesses are unknown.
- **Solution:** Run it against a registry that supports it.
- **Acceptance criteria:** A result with no high-risk items, or each explained.
- **Dependencies:** None
- **Related IDs:** New

### GAP-077

**Job secret and email preview** · PARTIAL · P3 · fix before: later

- **Problem:** The job secret uses a plain comparison, and the email preview is public (sample data only).
- **Evidence:** Live 24 Dec: `/api/email-preview` returned 200. Read: `src/app/api/cron/abandoned-carts/route.ts:19`
- **Business impact:** Low.
- **Solution:** Safe comparison; staff-only preview.
- **Acceptance criteria:** A visitor gets "not found".
- **Dependencies:** None
- **Related IDs:** T36, SEC-14
