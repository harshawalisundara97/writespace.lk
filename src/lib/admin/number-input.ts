// Strict reading of numbers typed by staff (product form, CSV import). A blank or
// unreadable value is an error, never a silent 0 (WS-004).
import { toMinor } from "@/lib/pricing/money";

export type Parsed = { ok: true; value: number } | { ok: false; error: string };

const MAX_INT = 2_147_483_647; // Postgres int

/** Major-unit price text ("250.50") to integer minor units. */
export function parsePrice(text: string): Parsed {
  const t = text.trim();
  if (!t) return { ok: false, error: "price is blank" };
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false, error: `"${t}" is not a valid price (use digits only, like 1200 or 1200.50)` };
  const value = toMinor(Number(t));
  return value <= MAX_INT ? { ok: true, value } : { ok: false, error: `"${t}" is too large` };
}

/** Whole, non-negative count. */
export function parseCount(text: string): Parsed {
  const t = text.trim();
  if (!t) return { ok: false, error: "number is blank" };
  if (!/^\d+$/.test(t)) return { ok: false, error: `"${t}" is not a whole number (use digits only, like 1200)` };
  const value = Number(t);
  return value <= MAX_INT ? { ok: true, value } : { ok: false, error: `"${t}" is too large` };
}
