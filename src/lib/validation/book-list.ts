import { z } from "zod";
import { MAX_LINES, MAX_QTY } from "@/lib/booklist/match";

// Saved school book list admin input (TASK-NEXT-004c). Mirrors the
// `school_book_lists` / `school_book_list_items` schema
// (supabase/migrations/0028_school_book_lists.sql).

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

export const bookListItemSchema = z.object({
  label: z.string().transform(squash).pipe(z.string().min(1, "Every line needs the school's wording").max(200, "Line text is too long (max 200)")),
  product_id: z.string().uuid("Pick a product").nullable().optional(),
  variant_id: z.string().uuid().nullable().optional(),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(MAX_QTY, `Quantity can be at most ${MAX_QTY}`),
});

export const bookListSchema = z.object({
  id: z.string().uuid().optional(),
  school: z.string().transform(squash).pipe(z.string().min(2, "Enter the school name").max(120)),
  grade: z.string().transform(squash).pipe(z.string().min(1, "Enter the grade").max(40)),
  academic_year: z.number().int().min(2020, "Enter a valid academic year").max(2100, "Enter a valid academic year"),
  notes: z.string().max(1000).optional().or(z.literal("")),
  status: z.enum(["draft", "published"]).default("draft"),
  items: z.array(bookListItemSchema).min(1, "Add at least one line").max(MAX_LINES, `A list can have at most ${MAX_LINES} lines`),
});

export type BookListInput = z.input<typeof bookListSchema>;
export type BookListItemInput = z.infer<typeof bookListItemSchema>;

export interface NormalizedBookListItem {
  label: string;
  product_id: string | null;
  variant_id: string | null;
  quantity: number;
  position: number;
}

// Unlike bundles, the same product may appear on several lines (a school can ask
// for "CR books 80pg" and "CR books 120pg"). A variant without a product is dropped,
// and positions follow the given order.
export function normalizeBookListItems(items: BookListItemInput[]): NormalizedBookListItem[] {
  return items.map((it, position) => {
    const product_id = it.product_id ?? null;
    return { label: it.label, product_id, variant_id: product_id ? it.variant_id ?? null : null, quantity: it.quantity, position };
  });
}
