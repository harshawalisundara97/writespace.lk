// The shop's promises to customers, in one place so every page says the same thing
// (WS-003). Decided by Harsha on 2026-12-22 — change them here, not in page copy.

/** Change-of-mind return period, counted from delivery. */
export const RETURN_DAYS = 14;
/** Separate limit for reporting damaged, faulty or wrong items, counted from delivery. */
export const DAMAGE_REPORT_DAYS = 7;
/** How long a refund takes once the return is received and checked. */
export const REFUND_TIME = "5–7 working days";

/** Delivery estimates, counted from dispatch, excluding Sundays and public holidays. */
export const DELIVERY_TIMES = [
  { area: "Colombo & suburbs", time: "1–2 working days" },
  { area: "Other major towns", time: "2–4 working days" },
  { area: "Remote areas", time: "3–6 working days" },
] as const;

/** The same estimates as a phrase, for running text. */
export const DELIVERY_TIMES_TEXT =
  "1–2 working days for Colombo and suburbs, 2–4 for other major towns and 3–6 for remote areas";
