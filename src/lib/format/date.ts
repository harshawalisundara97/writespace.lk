// All customer- and staff-facing dates/times are shown in Sri Lanka time.
// Timestamps are stored in UTC (timestamptz); without an explicit zone, server
// components format in the server's zone (UTC on Vercel) while client components
// use the viewer's clock — that produced a 5h30m gap between pages.
export const LK_TIME_ZONE = "Asia/Colombo";

/** Intl formatter pinned to Sri Lanka time. */
export function lkFormat(options: Intl.DateTimeFormatOptions, locale = "en-GB") {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: LK_TIME_ZONE });
}

/** e.g. 27/11/2026 — replaces bare toLocaleDateString(). */
export const formatLkDate = (iso: string | Date) => lkFormat({ day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));

/** e.g. 27/11/2026, 22:45:07 — replaces bare toLocaleString(). */
export const formatLkDateTime = (iso: string | Date) =>
  lkFormat({ day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(iso));
