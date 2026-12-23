// Shop promises shown on more than one page (WS-003). Confirmed by Harsha
// 2026-12-22 — change them here so every page keeps saying the same thing.

/** Change-of-mind returns, counted from delivery. */
export const RETURN_DAYS = 14;

/** Refund time once a return has been received and inspected. */
export const REFUND_TIME = "5–7 working days";

/** Standard delivery times, counted from dispatch (Sundays and public holidays excluded). */
export const DELIVERY_TIMES = [
  { area: "Colombo & suburbs", days: "1–2" },
  { area: "Other major towns", days: "2–4" },
  { area: "Remote areas", days: "3–6" },
] as const;

/** "Colombo & suburbs 1–2 working days, other major towns 2–4, remote areas 3–6" */
export const DELIVERY_TIMES_SUMMARY = DELIVERY_TIMES
  .map((t, i) => (i === 0 ? `${t.area} ${t.days} working days` : `${t.area.toLowerCase()} ${t.days}`))
  .join(", ");
