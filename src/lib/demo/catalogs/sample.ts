import type { Banner, PriceTier, ProductSpecs, ProductWithVariants } from "@/lib/types";
import type { SavedBookList } from "@/lib/booklist/saved";
import type { BundleDef, DemoCatalog, DemoOrder, DemoRefund, DemoReview } from "../catalog-types";

// The original six fictional sample products and everything that points at them
// (mirrors supabase/seed.sql). Moved verbatim from ../data.ts in RCAT-01.

const now = new Date().toISOString();
const d = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400_000).toISOString();

function product(
  id: string, cat: string, name: string, slug: string, brand: string,
  age: "kids" | "adults" | "all", desc: string,
  variants: { sku: string; name?: string; price: number; compareAt?: number; stock: number }[],
  spec: ProductSpecs = {},
  tiers: PriceTier[] = [],
): ProductWithVariants {
  return {
    id, category_id: cat, name, slug, description: desc, brand, age_group: age,
    status: "published", images: [], seo_title: null, seo_description: null, specs: spec, price_tiers: tiers, created_at: now,
    product_variants: variants.map((v, i) => ({
      id: `${id}-v${i}`, product_id: id, sku: v.sku, name: v.name ?? null, options: {},
      price_minor: v.price, compare_at_minor: v.compareAt ?? null, currency: "LKR",
      position: i, is_active: true,
      inventory: { variant_id: `${id}-v${i}`, on_hand: v.stock, reserved: 0, low_stock_threshold: 5 },
    })),
  };
}

const products: ProductWithVariants[] = [
  product("p1", "c4", "Rainbow Gel Pens (12-pack)", "rainbow-gel-pens-12", "DooWrite", "kids",
    "Smooth-writing glitter gel pens in 12 vivid colours. Perfect for kids' journals and doodles.",
    [{ sku: "WS-GEL-12", name: "12-pack", price: 85000, compareAt: 120000, stock: 120 }]),
  product("p2", "c1", "Classic Fountain Pen", "classic-fountain-pen", "Inkwell", "adults",
    "Brushed-steel fountain pen with a fine nib. Gift-boxed with two ink cartridges.",
    [{ sku: "WS-FP-BLK", name: "Black / Fine", price: 345000, stock: 40 }]),
  product("p3", "c2", "A5 Dotted Notebook", "a5-dotted-notebook", "PaperCo", "all",
    "160gsm bleed-proof dotted pages, lay-flat binding, elastic closure. Ideal for bullet journaling.",
    [{ sku: "WS-NB-A5-TEAL", name: "A5 / Teal", price: 150000, stock: 75 }, { sku: "WS-NB-A5-BLK", name: "A5 / Black", price: 150000, stock: 3 }], { gsm: 160, paper_size: "A5", ruling: "Dotted", sheet_count: 160 }, [{ min_qty: 5, discount_bps: 500 }, { min_qty: 10, discount_bps: 1000 }]),
  product("p4", "c3", "Watercolour Paint Set (24)", "watercolour-set-24", "ArtLab", "all",
    "24 half-pans of vibrant, blendable watercolour with a travel brush. Non-toxic.",
    [{ sku: "WS-WC-24", name: "24 half-pans", price: 275000, compareAt: 320000, stock: 60 }]),
  product("p5", "c4", "Jumbo Crayons (24)", "jumbo-crayons-24", "DooWrite", "kids",
    "Chunky, easy-grip crayons for little hands. Washable and non-toxic.",
    [{ sku: "WS-CRAY-24", name: "24-pack", price: 62000, stock: 200 }]),
  product("p6", "c5", "Bamboo Desk Organizer", "bamboo-desk-organizer", "DeskLife", "adults",
    "Minimalist bamboo caddy with slots for pens, phone, notes and clips. Sustainably sourced.",
    [{ sku: "WS-ORG-BMB", name: "Natural bamboo", price: 420000, compareAt: 520000, stock: 35 }]),
];

const COLLECTION_MEMBERS: Record<string, string[]> = {
  "back-to-school": ["p1", "p5"],
  "new-arrivals": ["p3", "p2"],
  "deals-of-the-day": ["p1", "p4", "p6"],
};

// ---- demo bundles / school packs (curated / grade packs) ----
const BUNDLE_DEFS: BundleDef[] = [
  {
    bundle: { id: "bun1", name: "Grade 1–3 Starter Pack", slug: "grade-1-3-starter-pack", description: "Everything a young learner needs for the new term — chunky crayons, smooth gel pens and ruled notebooks, picked for small hands.", age_group: "kids", grade_label: "Grade 1–3", image_url: null, bundle_price_minor: 459000, is_featured: true, position: 1, status: "published", created_at: now },
    items: [{ productId: "p5", quantity: 2 }, { productId: "p1", quantity: 1 }, { productId: "p3", quantity: 2 }],
  },
  {
    bundle: { id: "bun2", name: "Office Essentials Pack", slug: "office-essentials-pack", description: "A desk-ready set for grown-ups — a classic fountain pen, a bamboo organizer and a dotted notebook for notes and planning.", age_group: "adults", grade_label: "Office starter", image_url: null, bundle_price_minor: 829000, is_featured: true, position: 2, status: "published", created_at: now },
    items: [{ productId: "p2", quantity: 1 }, { productId: "p6", quantity: 1 }, { productId: "p3", quantity: 1 }],
  },
  {
    bundle: { id: "bun3", name: "Little Artist Pack", slug: "little-artist-pack", description: "Spark creativity with a vibrant watercolour set, jumbo crayons and glitter gel pens — a complete art kit in one.", age_group: "kids", grade_label: "Ages 4+", image_url: null, bundle_price_minor: null, is_featured: false, position: 3, status: "published", created_at: now },
    items: [{ productId: "p4", quantity: 1 }, { productId: "p5", quantity: 1 }, { productId: "p1", quantity: 1 }],
  },
];

function bookLists(): SavedBookList[] {
  return [{
    id: "bl1", school: "Sample Primary School, Colombo", grade: "Grade 3", academic_year: 2027,
    notes: "Sample list for local testing.", status: "published", created_at: now, updated_at: now,
    items: [
      { id: "bl1-1", label: "CR exercise books", product_id: "p3", variant_id: "p3-v0", quantity: 4, position: 0 },
      { id: "bl1-2", label: "Crayons 24 colours", product_id: "p5", variant_id: "p5-v0", quantity: 1, position: 1 },
      { id: "bl1-3", label: "Gel pens", product_id: "p1", variant_id: "p1-v0", quantity: 2, position: 2 },
      { id: "bl1-4", label: "Geometry box", product_id: null, variant_id: null, quantity: 1, position: 3 },
    ],
  }];
}

const banners: Banner[] = [
  { id: "b1", title: "Back to School — up to 30% off", image_url: null, link_url: "/c/kids-corner", placement: "home_hero", position: 1 },
  { id: "b2", title: "New journals just landed", image_url: null, link_url: "/products/a5-dotted-notebook", placement: "home_hero", position: 2 },
  { id: "b3", title: "Free delivery over LKR 5,000", image_url: null, link_url: "/promotions", placement: "promo_strip", position: 1 },
  { id: "b4", title: "Festive Season Sale — up to 40% off desk goods", image_url: null, link_url: "/promotions", placement: "home_ad", position: 1 },
  { id: "b5", title: "Ready-made packs for school and office", image_url: null, link_url: "/bundles", placement: "home_ad", position: 2 },
  { id: "b6", title: "New arrivals every week", image_url: null, link_url: "/products?sort=newest", placement: "home_ad", position: 3 },
];

const DEMO_REVIEWS: Record<string, DemoReview[]> = {
  p1: [
    { id: "r1", rating: 5, title: "Kids love them", body: "Bright colours and they write so smoothly. My daughter uses them every day.", author: "Nimali P.", created_at: d(4), verified: true },
    { id: "r2", rating: 4, title: "Great value", body: "Good set for the price. One pen was a little faint but the rest are perfect.", author: "Rajiv S.", created_at: d(12), verified: true },
    { id: "r3", rating: 5, title: "Vivid and fun", body: "The glitter ones are a hit for journaling.", author: "Ayesha K.", created_at: d(20), verified: false },
  ],
  p2: [
    { id: "r4", rating: 5, title: "Feels premium", body: "Lovely weight and a smooth nib. The gift box is a nice touch.", author: "Dilshan R.", created_at: d(6), verified: true },
    { id: "r5", rating: 4, title: "Elegant", body: "Writes beautifully. Wish it came with more ink colours.", author: "Fathima N.", created_at: d(18), verified: true },
  ],
  p3: [
    { id: "r6", rating: 5, title: "Perfect for bullet journaling", body: "The dotted pages are exactly 5mm and the paper handles fountain pen ink with no bleed.", author: "Tharindu W.", created_at: d(3), verified: true },
    { id: "r7", rating: 5, title: "Lays flat", body: "Binding is excellent, stays open on the desk.", author: "Sanduni J.", created_at: d(9), verified: true },
    { id: "r8", rating: 4, title: "Good quality", body: "Cover could be a bit sturdier but the paper is lovely.", author: "Kasun M.", created_at: d(15), verified: false },
  ],
  p4: [
    { id: "r9", rating: 5, title: "Rich pigments", body: "Blends beautifully and the travel brush is handy.", author: "Ishara D.", created_at: d(7), verified: true },
  ],
  p6: [
    { id: "r10", rating: 4, title: "Tidy desk at last", body: "Sturdy bamboo and fits all my pens and sticky notes.", author: "Menaka T.", created_at: d(10), verified: true },
  ],
};

// CUST-07 demo: helpful counts and a few photos (local images) so the PDP and admin show them.
const DEMO_HELPFUL: Record<string, number> = { r1: 4, r2: 11, r3: 1, r4: 6, r6: 9, r7: 2, r8: 3, r9: 1 };
const DEMO_PHOTOS: Record<string, string[]> = {
  r2: ["/images/gel-pens.jpg"],
  r4: ["/images/fountain-pen.jpg"],
  r6: ["/images/dotted-notebook.jpg", "/images/banner-journals.jpg"],
};

const addr = (full_name: string, line1: string, city: string, phone: string): Record<string, string> => ({ full_name, line1, city, postal_code: "00300", phone, country: "LK" });

const orders: DemoOrder[] = [
  {
    id: "o1", order_number: "WS-20261106-1042", email: "nimali@example.com", status: "paid", currency: "LKR",
    subtotal_minor: 235000, discount_minor: 23500, shipping_minor: 35000, tax_minor: 0, total_minor: 246500,
    shipping_address: addr("Nimali Perera", "42 Galle Road", "Colombo 03", "+94 77 123 4567"),
    tracking_number: null, notes: null, created_at: d(1), placed_at: d(1),
    items: [
      { id: "oi1", product_name: "Rainbow Gel Pens (12-pack)", sku: "WS-GEL-12", unit_price_minor: 85000, quantity: 1, line_total_minor: 85000, variant_id: "p1-v0" },
      { id: "oi2", product_name: "A5 Dotted Notebook", sku: "WS-NB-A5-TEAL", unit_price_minor: 150000, quantity: 1, line_total_minor: 150000, variant_id: "p3-v0" },
    ],
    payment: { id: "pay1", provider: "stripe", provider_payment_id: "pi_demo_1", status: "succeeded", amount_minor: 246500, currency: "LKR" },
    activity: [
      { id: "ac1", action: "order.placed", after: { status: "pending_payment" }, created_at: d(1) },
      { id: "ac2", action: "order.paid", after: { status: "paid" }, created_at: d(1) },
    ],
  },
  {
    id: "o2", order_number: "WS-20261104-2210", email: "dilshan@example.com", status: "shipped", currency: "LKR",
    subtotal_minor: 420000, discount_minor: 0, shipping_minor: 0, tax_minor: 0, total_minor: 420000,
    shipping_address: addr("Dilshan Rodrigo", "18 Temple Lane", "Kandy", "+94 71 987 6543"),
    tracking_number: "LK4820193", courier: "domex", tracking_url: "https://www.domex.lk/", notes: "Gift wrap requested.", created_at: d(3), placed_at: d(3),
    items: [{ id: "oi3", product_name: "Bamboo Desk Organizer", sku: "WS-ORG-BMB", unit_price_minor: 420000, quantity: 1, line_total_minor: 420000, variant_id: "p6-v0" }],
    payment: { id: "pay2", provider: "stripe", provider_payment_id: "pi_demo_2", status: "succeeded", amount_minor: 420000, currency: "LKR" },
    activity: [
      { id: "ac3", action: "order.placed", after: { status: "pending_payment" }, created_at: d(3) },
      { id: "ac4", action: "order.paid", after: { status: "paid" }, created_at: d(3) },
      { id: "ac5", action: "order.transition", after: { status: "fulfilled" }, created_at: d(2) },
      { id: "ac6", action: "order.transition", after: { status: "shipped" }, created_at: d(2) },
    ],
  },
  {
    id: "o3", order_number: "WS-20261106-5587", email: "ayesha@example.com", status: "pending_payment", currency: "LKR",
    subtotal_minor: 275000, discount_minor: 0, shipping_minor: 35000, tax_minor: 0, total_minor: 310000,
    shipping_address: addr("Ayesha Khan", "7 Lake Drive", "Negombo", "+94 76 222 3344"),
    tracking_number: null, notes: null, created_at: d(0), placed_at: null,
    items: [{ id: "oi4", product_name: "Watercolour Paint Set (24)", sku: "WS-WC-24", unit_price_minor: 275000, quantity: 1, line_total_minor: 275000, variant_id: "p4-v0" }],
    payment: null,
    activity: [{ id: "ac7", action: "order.placed", after: { status: "pending_payment" }, created_at: d(0) }],
  },
];

// ---- demo co-purchase history (CUST-03 frequently bought together; mirrors seed.sql) ----
// Kept apart from demoOrders so admin dashboard/customer stats stay unchanged.
const basket = (n: number, status: string, productIds: string[]) =>
  Array.from({ length: n }, () => ({ status, productIds }));

const orderBaskets: { status: string; productIds: string[] }[] = [
  ...basket(4, "delivered", ["p1", "p5"]),
  ...basket(3, "paid", ["p3", "p1"]),
  ...basket(3, "delivered", ["p2", "p6", "p3"]),
  ...basket(2, "delivered", ["p4", "p5"]),     // below the 3-order threshold
  ...basket(3, "cancelled", ["p4", "p1"]),     // cancelled — never counted
];

const refunds: DemoRefund[] = [
  { id: "rf1", order_id: "o2", order_number: "WS-20261104-2210", email: "dilshan@example.com", amount_minor: 42000, currency: "LKR", reason: "Minor scratch on lid — partial goodwill refund", status: "succeeded", restocked: false, created_at: d(1) },
  { id: "rf2", order_id: "o1", order_number: "WS-20261106-1042", email: "nimali@example.com", amount_minor: 85000, currency: "LKR", reason: "One pen dried out — refunded item", status: "succeeded", restocked: true, created_at: d(0) },
];

export const sampleCatalog: DemoCatalog = {
  name: "sample",
  products,
  collectionMembers: COLLECTION_MEMBERS,
  bundleDefs: BUNDLE_DEFS,
  bookLists,
  banners,
  reviews: DEMO_REVIEWS,
  reviewHelpful: DEMO_HELPFUL,
  reviewPhotos: DEMO_PHOTOS,
  orders,
  orderBaskets,
  refunds,
  topProducts: [{ name: "A5 Dotted Notebook", qty: 1 }, { name: "Bamboo Desk Organizer", qty: 1 }, { name: "Rainbow Gel Pens (12-pack)", qty: 1 }],
};
