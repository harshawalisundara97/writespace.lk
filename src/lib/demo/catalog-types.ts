import type { Banner, Bundle, ProductWithVariants } from "@/lib/types";
import type { SavedBookList } from "@/lib/booklist/saved";
import type { ReviewView } from "@/lib/reviews/types";

// Shape of a demo catalogue (RCAT-01). Everything that depends on which products
// exist lives in one of these; catalogue-independent fixtures stay in ../data.ts.

export interface DemoOrderItem { id: string; product_name: string; sku: string; unit_price_minor: number; quantity: number; line_total_minor: number; variant_id: string }
export interface DemoActivity { id: string; action: string; after: unknown; created_at: string }
export interface DemoOrder {
  id: string; order_number: string; email: string; status: string; currency: string;
  subtotal_minor: number; discount_minor: number; shipping_minor: number; tax_minor: number; total_minor: number;
  shipping_address: Record<string, string>; delivery_method?: string; tracking_number: string | null; courier?: string | null; tracking_url?: string | null; notes: string | null;
  created_at: string; placed_at: string | null;
  items: DemoOrderItem[];
  payment: { id: string; provider: string; provider_payment_id: string | null; status: string; amount_minor: number; currency: string } | null;
  activity: DemoActivity[];
}

export interface DemoRefund {
  id: string; order_id: string; order_number: string; email: string;
  amount_minor: number; currency: string; reason: string | null;
  status: string; restocked: boolean; created_at: string;
}

export type BundleDef = { bundle: Bundle; items: { productId: string; variantId?: string; quantity: number }[] };

export type DemoReview = Omit<ReviewView, "helpful" | "photos">;

export interface DemoCatalog {
  name: string;
  products: ProductWithVariants[];
  /** Collection slug -> product ids. */
  collectionMembers: Record<string, string[]>;
  bundleDefs: BundleDef[];
  bookLists: () => SavedBookList[];
  banners: Banner[];
  reviews: Record<string, DemoReview[]>;
  reviewHelpful: Record<string, number>;
  reviewPhotos: Record<string, string[]>;
  orders: DemoOrder[];
  /** Co-purchase history for "frequently bought together" (kept apart from orders). */
  orderBaskets: { status: string; productIds: string[] }[];
  refunds: DemoRefund[];
  topProducts: { name: string; qty: number }[];
}
