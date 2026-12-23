import { DEFAULT_COD_SETTINGS } from "@/lib/checkout/cod";
import { DEFAULT_GIFT_SETTINGS } from "@/lib/checkout/gift";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty/rules";
import type {
  Banner, BundleItem, BundleWithItems, Category, Collection, ProductWithVariants, Promotion,
} from "@/lib/types";
import { DEFAULT_DELIVERY_SETTINGS } from "@/lib/checkout/delivery";
import type { SavedBookList } from "@/lib/booklist/saved";
import { getDemoCatalog, DEMO_CATALOG_NAMES, demoCatalogName } from "./catalog";
import type { DemoOrder, DemoRefund } from "./catalog-types";

export type { DemoOrder, DemoOrderItem, DemoActivity, DemoRefund } from "./catalog-types";
export { DEMO_CATALOG_NAMES, demoCatalogName };

// In-repo demo dataset mirroring supabase/seed.sql, used when Supabase isn't
// configured so the storefront is viewable with zero setup. Product-dependent
// fixtures come from the selected demo catalogue (./catalogs, DEMO_CATALOG).

const C = getDemoCatalog();

const now = new Date().toISOString();

export const demoCategories: Category[] = [
  { id: "c1", parent_id: null, name: "Writing & Pens", slug: "writing-pens", description: null, age_group: "all", position: 1, is_featured: true },
  { id: "c2", parent_id: null, name: "Notebooks & Paper", slug: "notebooks-paper", description: null, age_group: "all", position: 2, is_featured: true },
  { id: "c3", parent_id: null, name: "Art & Craft", slug: "art-craft", description: null, age_group: "all", position: 3, is_featured: true },
  { id: "c4", parent_id: null, name: "Kids Corner", slug: "kids-corner", description: "Bright, safe supplies for little hands.", age_group: "kids", position: 4, is_featured: true },
  { id: "c5", parent_id: null, name: "Office & Desk", slug: "office-desk", description: null, age_group: "adults", position: 5, is_featured: true },
];

export const demoCollections: Collection[] = [
  { id: "k1", name: "Back to School", slug: "back-to-school", description: null, is_featured: true, position: 1 },
  { id: "k2", name: "New Arrivals", slug: "new-arrivals", description: null, is_featured: true, position: 2 },
  { id: "k3", name: "Deals of the Day", slug: "deals-of-the-day", description: null, is_featured: true, position: 3 },
];

export const demoProducts: ProductWithVariants[] = C.products;

export function demoCollectionProducts(slug: string): ProductWithVariants[] {
  const ids = C.collectionMembers[slug] ?? [];
  return demoProducts.filter((p) => ids.includes(p.id));
}

// ---- demo bundles / school packs (curated / grade packs) ----
const BUNDLE_DEFS = C.bundleDefs;
type BundleDef = (typeof BUNDLE_DEFS)[number];

function buildBundle(def: BundleDef): BundleWithItems {
  const items: BundleItem[] = def.items.flatMap((it) => {
    const product = demoProducts.find((p) => p.id === it.productId);
    if (!product) return [];
    const variant = it.variantId
      ? product.product_variants.find((v) => v.id === it.variantId) ?? null
      : product.product_variants[0] ?? null;
    return [{ quantity: it.quantity, product, variant }];
  });
  return { ...def.bundle, items };
}

export function demoBundles(): BundleWithItems[] {
  return BUNDLE_DEFS.map(buildBundle);
}

export function demoBundleBySlug(slug: string): BundleWithItems | null {
  const def = BUNDLE_DEFS.find((d) => d.bundle.slug === slug);
  return def ? buildBundle(def) : null;
}

export function demoBundleById(id: string): BundleWithItems | null {
  const def = BUNDLE_DEFS.find((d) => d.bundle.id === id);
  return def ? buildBundle(def) : null;
}

// ---- demo saved school book lists (TASK-NEXT-004c; mirrors supabase/seed.sql) ----
export function demoBookLists(): SavedBookList[] {
  return C.bookLists();
}

export const demoBanners: Banner[] = C.banners;

const endOfDay = new Date(); endOfDay.setHours(23, 59, 59, 0);

export const demoPromotions: Promotion[] = [
  { id: "promo1", name: "Welcome 10%", type: "percentage", value: 10, code: "WELCOME10", meta: {}, min_subtotal_minor: 0, usage_limit: null, per_customer_limit: null, stackable: false, priority: 10, is_active: true, starts_at: null, ends_at: null },
  { id: "promo2", name: "Deal of the Day -15%", type: "percentage", value: 15, code: null, meta: {}, min_subtotal_minor: 0, usage_limit: null, per_customer_limit: null, stackable: false, priority: 20, is_active: true, starts_at: null, ends_at: endOfDay.toISOString() },
  { id: "promo3", name: "Free shipping over LKR 5,000", type: "free_shipping", value: 0, code: null, meta: {}, min_subtotal_minor: 500000, usage_limit: null, per_customer_limit: null, stackable: true, priority: 5, is_active: true, starts_at: null, ends_at: null },
];

export const demoSettings = {
  flat_shipping_minor: 35000,
  free_shipping_threshold_minor: 500000,
  tax_rate_bps: 0,
  currency: "LKR",
  store_name: "WriteSpace.lk",
  support_email: "hello@writespace.lk",
  support_phone: "+94 11 234 5678",
  whatsapp: "+94 77 123 4567",
  address: "128 Galle Road, Colombo 03, Sri Lanka",
  instagram_url: "https://instagram.com/writespace.lk",
  facebook_url: "https://facebook.com/writespace.lk",
  ...DEFAULT_DELIVERY_SETTINGS,
  express_enabled: false, // off until a courier confirms 1–2 days island-wide (WS-003)
  ...DEFAULT_COD_SETTINGS,
  cod_enabled: true,
  ...DEFAULT_GIFT_SETTINGS,
  gift_wrap_enabled: true,
  ...DEFAULT_LOYALTY_SETTINGS,
  loyalty_enabled: true,
};

/** What shoppers see on the preview site: no made-up ways to contact the shop (WS-003). */
export const demoStoreSettings = {
  ...demoSettings,
  support_email: null, support_phone: null, whatsapp: null, address: null, instagram_url: null, facebook_url: null,
};

// ---- admin demo helpers ----
export function demoDashboard(rangeDays = 7) {
  const now = Date.now();
  const start = now - rangeDays * 86400_000;
  const cur = demoOrders.filter((o) => PAID.includes(o.status) && new Date(o.created_at).getTime() >= start);
  const revenue = cur.reduce((s, o) => s + o.total_minor, 0);
  const aov = cur.length ? Math.round(revenue / cur.length) : 0;
  const mkDelta = (v: number) => ({ value: v > 0 ? "+100%" : "0%", positive: true });

  const byDay = new Map<string, number>();
  for (let i = rangeDays - 1; i >= 0; i--) byDay.set(new Date(now - i * 86400_000).toISOString().slice(0, 10), 0);
  for (const o of cur) { const k = o.created_at.slice(0, 10); if (byDay.has(k)) byDay.set(k, (byDay.get(k) ?? 0) + o.total_minor); }
  const revenueSeries = Array.from(byDay.entries()).map(([date, minor]) => ({ date: date.slice(5), revenue: Math.round(minor / 100) }));

  const catMap = new Map<string, number>();
  for (const o of cur) for (const it of o.items) catMap.set(catNameOf(it.variant_id), (catMap.get(catNameOf(it.variant_id)) ?? 0) + it.line_total_minor);
  const categoryBreakdown = Array.from(catMap.entries()).map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue);

  const recentOrders = [...demoOrders].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 6)
    .map((o) => ({ id: o.id, order_number: o.order_number, status: o.status, total_minor: o.total_minor, currency: o.currency, created_at: o.created_at }));

  const low = demoProducts.flatMap((p) =>
    p.product_variants.filter((v) => (v.inventory?.on_hand ?? 0) - (v.inventory?.reserved ?? 0) <= (v.inventory?.low_stock_threshold ?? 5))
      .map((v) => ({ variant_id: v.id, on_hand: v.inventory!.on_hand, reserved: v.inventory!.reserved, low_stock_threshold: v.inventory!.low_stock_threshold, variant: { sku: v.sku, name: v.name, product: { name: p.name } } })),
  ).slice(0, 8);

  const topProducts = C.topProducts;

  return {
    currency: "LKR", range: rangeDays,
    kpis: {
      revenue: { value: revenue, delta: mkDelta(revenue) },
      orders: { value: cur.length, delta: mkDelta(cur.length) },
      aov: { value: aov, delta: mkDelta(aov) },
      repeatRate: { value: 0, delta: { value: "0%", positive: true } },
    },
    revenueSeries, categoryBreakdown, recentOrders, low, topProducts,
  };
}

// ---- demo reviews ----
import type { ReviewView } from "@/lib/reviews/types";

const d = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400_000).toISOString();

export function demoProductReviews(productId: string): ReviewView[] {
  return (C.reviews[productId] ?? []).map((r) => ({
    ...r,
    helpful: C.reviewHelpful[r.id] ?? 0,
    photos: (C.reviewPhotos[r.id] ?? []).map((url) => ({ url })),
  }));
}

// ---- demo orders (so the admin ops views are viewable without a backend) ----
export const demoOrders: DemoOrder[] = C.orders;

// ---- demo co-purchase history (CUST-03 frequently bought together) ----
export const demoOrderBaskets: { status: string; productIds: string[] }[] = C.orderBaskets;

const PAID = ["paid", "fulfilled", "shipped", "delivered"];
const catNameOf = (variantId: string) => {
  const pid = variantId.split("-")[0];
  const prod = demoProducts.find((p) => p.id === pid);
  return demoCategories.find((c) => c.id === prod?.category_id)?.name ?? "Uncategorized";
};

export function demoAdminOrderRows() {
  return demoOrders.map((o) => ({ id: o.id, order_number: o.order_number, email: o.email, status: o.status, total_minor: o.total_minor, currency: o.currency, created_at: o.created_at }));
}

export function demoAdminOrder(id: string) {
  const o = demoOrders.find((x) => x.id === id);
  if (!o) return null;
  return { order: o, items: o.items, payment: o.payment, refunds: demoRefunds.filter((r) => r.order_id === id), activity: o.activity };
}

export const demoRefunds: DemoRefund[] = C.refunds;

export function demoAdminRefunds(): DemoRefund[] {
  return [...demoRefunds].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

// ---- demo customers (so the admin customers views are viewable without a backend) ----
export interface DemoCustomer {
  id: string; email: string; full_name: string | null; phone: string | null;
  is_blocked: boolean; created_at: string;
}

export const demoCustomers: DemoCustomer[] = [
  { id: "cust1", email: "nimali@example.com", full_name: "Nimali Perera", phone: "+94 77 123 4567", is_blocked: false, created_at: d(30) },
  { id: "cust2", email: "dilshan@example.com", full_name: "Dilshan Rodrigo", phone: "+94 71 987 6543", is_blocked: false, created_at: d(48) },
  { id: "cust3", email: "ayesha@example.com", full_name: "Ayesha Khan", phone: "+94 76 222 3344", is_blocked: false, created_at: d(7) },
  { id: "cust4", email: "demo@writespace.lk", full_name: "Demo Shopper", phone: "+94 77 000 0000", is_blocked: false, created_at: d(60) },
];

function demoCustomerStats(email: string) {
  const mine = demoOrders.filter((o) => o.email === email);
  const spent = mine.filter((o) => PAID.includes(o.status)).reduce((s, o) => s + o.total_minor, 0);
  return { count: mine.length, spent };
}

export function demoAdminCustomers() {
  return demoCustomers.map((c) => {
    const { count, spent } = demoCustomerStats(c.email);
    return { ...c, orders: count, spent };
  });
}

export function demoAdminCustomer(id: string) {
  const customer = demoCustomers.find((c) => c.id === id);
  if (!customer) return null;
  const orders = demoOrders
    .filter((o) => o.email === customer.email)
    .map((o) => ({ id: o.id, order_number: o.order_number, status: o.status, total_minor: o.total_minor, currency: o.currency, created_at: o.created_at }));
  return { customer, orders };
}

// ---- demo signed-in user (so account pages are viewable without a backend) ----
export const demoUser = {
  id: "demo-user",
  email: "demo@writespace.lk",
  full_name: "Demo Shopper",
  phone: "+94 77 000 0000",
};

// ---- demo saved addresses (so the address book is viewable without a backend) ----
export const demoAddresses = [
  { id: "addr-home", label: "Home", full_name: "Demo Shopper", phone: "+94 77 000 0000", line1: "42 Galle Road", line2: null as string | null, city: "Colombo 03", postal_code: "00300" as string | null, country: "LK", is_default: true },
  { id: "addr-office", label: "Office", full_name: "Demo Shopper", phone: "+94 11 234 5678", line1: "120 Union Place", line2: "4th Floor" as string | null, city: "Colombo 02", postal_code: "00200" as string | null, country: "LK", is_default: false },
];

// ---- loyalty demo (TASK-NEXT-008b) ----
export function demoLoyalty() {
  const day = 86400_000;
  const at = (n: number) => new Date(Date.now() - n * day).toISOString();
  const exp = (n: number) => new Date(Date.now() - n * day + 365 * day).toISOString();
  const history = [
    { id: "lp3", kind: "reverse" as const, points: -5, note: null, created_at: at(2), expires_at: null, order_number: "WS-10418" },
    { id: "lp2", kind: "earn" as const, points: 48, note: null, created_at: at(9), expires_at: exp(9), order_number: "WS-10412" },
    { id: "lp1", kind: "earn" as const, points: 120, note: null, created_at: at(40), expires_at: exp(40), order_number: "WS-10377" },
  ];
  return { enabled: true, balance: 163, pointValueMinor: 100, history };
}

// ---- search synonyms + zero-result log demo (CUST-01) ----
export const demoSearchSynonyms: { id: string; term: string; alternatives: string[] }[] = [
  { id: "syn-1", term: "exercise book", alternatives: ["notebook"] },
  { id: "syn-2", term: "cr book", alternatives: ["notebook"] },
  { id: "syn-3", term: "rubber", alternatives: ["eraser"] },
  { id: "syn-4", term: "paint", alternatives: ["watercolour", "paint set"] },
  { id: "syn-5", term: "පොත", alternatives: ["notebook"] },
  { id: "syn-6", term: "பேனா", alternatives: ["pen"] },
];
export const demoSearchMisses: { term: string; count: number; last_seen: string }[] = [
  { term: "geometry box", count: 14, last_seen: now },
  { term: "school bag", count: 9, last_seen: now },
  { term: "atlas", count: 4, last_seen: now },
];
