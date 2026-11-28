// CUST-02 — "Recently viewed" products, kept client-side only (localStorage, no schema).
// Pure helpers so the list logic is unit-testable; every storage access is guarded
// because localStorage can be missing or throw (private mode, blocked site data, quota).

export const RECENT_KEY = "ws_recently_viewed";
export const MAX_RECENT = 12;
/** Fired on window after a same-tab write (the `storage` event only reaches other tabs). */
export const RECENT_EVENT = "ws:recently-viewed";

/** Display snapshot taken when the product page was viewed (refreshed on every revisit). */
export interface RecentItem {
  productId: string;
  slug: string;
  name: string;
  brand: string | null;
  price_minor: number;
  compare_at_minor: number | null;
  currency: string;
  imageUrl: string | null;
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

function isRecentItem(v: unknown): v is RecentItem {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.productId === "string" && o.productId !== ""
    && typeof o.slug === "string" && typeof o.name === "string"
    && typeof o.price_minor === "number" && Number.isFinite(o.price_minor)
    && typeof o.currency === "string"
    && (o.brand === null || typeof o.brand === "string")
    && (o.compare_at_minor === null || typeof o.compare_at_minor === "number")
    && (o.imageUrl === null || typeof o.imageUrl === "string");
}

/** Newest first, one entry per product, at most MAX_RECENT. */
export function pushRecent(list: RecentItem[], item: RecentItem): RecentItem[] {
  return [item, ...list.filter((i) => i.productId !== item.productId)].slice(0, MAX_RECENT);
}

/** Tolerant parse of the stored JSON: drops malformed entries and duplicates. */
export function parseRecent(raw: string | null): RecentItem[] {
  if (!raw) return [];
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const out: RecentItem[] = [];
  for (const v of data) {
    if (!isRecentItem(v) || seen.has(v.productId)) continue;
    seen.add(v.productId);
    out.push(v);
    if (out.length === MAX_RECENT) break;
  }
  return out;
}

export function readRecent(storage: StorageLike | null | undefined): RecentItem[] {
  if (!storage) return [];
  try { return parseRecent(storage.getItem(RECENT_KEY)); } catch { return []; }
}

export function writeRecent(storage: StorageLike | null | undefined, list: RecentItem[]): void {
  if (!storage) return;
  try { storage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT))); } catch { /* storage unavailable */ }
}
