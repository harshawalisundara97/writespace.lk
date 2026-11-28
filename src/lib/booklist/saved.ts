// Pure, client-safe helpers for saved school book lists (TASK-NEXT-004c).
// Staff paste a school's list, the 004a matcher proposes products, staff fix
// the rows and save the list per school + grade + academic year.
import type { BookListMatch, BookListProduct } from "@/lib/booklist/actions";
import { MAX_QTY } from "@/lib/booklist/match";
import type { ProductStatus } from "@/lib/types";

export interface SavedBookListItem {
  id: string;
  label: string;
  product_id: string | null;
  variant_id: string | null;
  quantity: number;
  position: number;
}

export interface SavedBookList {
  id: string;
  school: string;
  grade: string;
  academic_year: number;
  notes: string | null;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
  items: SavedBookListItem[];
}

/** Editable row in the admin form; "" = not set. */
export interface BookListItemDraft { label: string; product_id: string; variant_id: string; quantity: string }

/**
 * Turn matcher output into editable rows. The best match (if any) is preselected
 * with its first in-stock variant (else its first variant); unmatched lines keep
 * the school's wording with no product.
 */
export function draftsFromMatches(lines: Pick<BookListMatch, "name" | "quantity" | "best">[]): BookListItemDraft[] {
  return lines.map((l) => {
    const variants = l.best?.product.variants ?? [];
    const variant = variants.find((v) => v.available > 0) ?? variants[0];
    return {
      label: l.name,
      product_id: l.best?.product.id ?? "",
      variant_id: variant?.id ?? "",
      quantity: String(l.quantity),
    };
  });
}

/** School lists for the January term are prepared from October, so default to next year then. */
export function defaultAcademicYear(now: Date = new Date()): number {
  return now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
}

export function matchedCount(items: Pick<SavedBookListItem, "product_id">[]): number {
  return items.filter((i) => i.product_id).length;
}

// ---- storefront picker (TASK-NEXT-004d) ----

/** A published list as offered in the /book-list school/grade picker. */
export interface BookListOption { id: string; school: string; grade: string; academic_year: number; lines: number }

/** Schools with at least one published list, A–Z. */
export function pickerSchools(options: Pick<BookListOption, "school">[]): string[] {
  return Array.from(new Set(options.map((o) => o.school))).sort((a, b) => a.localeCompare(b));
}

/** A school's lists: newest academic year first, then grade in natural order ("Grade 2" before "Grade 10"). */
export function pickerGrades<T extends Pick<BookListOption, "school" | "grade" | "academic_year">>(options: T[], school: string): T[] {
  return options
    .filter((o) => o.school === school)
    .sort((a, b) => b.academic_year - a.academic_year || a.grade.localeCompare(b.grade, undefined, { numeric: true }));
}

/**
 * Turn a saved list's items into review lines for the /book-list page. A line is
 * "matched" when its product is still published with an active variant (the
 * saved variant is preferred); anything else is "unmatched" and keeps the
 * school's wording, so the parent can search or skip it.
 */
export function linesFromSavedItems(
  items: Pick<SavedBookListItem, "label" | "product_id" | "variant_id" | "quantity" | "position">[],
  products: Map<string, BookListProduct>,
): BookListMatch[] {
  return [...items]
    .sort((a, b) => a.position - b.position)
    .map((it, index) => {
      const product = it.product_id ? products.get(it.product_id) : undefined;
      const found = !!product && product.variants.length > 0;
      return {
        index,
        raw: it.label,
        name: it.label,
        quantity: Math.min(MAX_QTY, Math.max(1, it.quantity)),
        status: found ? "matched" : "unmatched",
        best: found ? { product: product!, score: 1 } : null,
        alternatives: [],
        variantId: found && product!.variants.some((v) => v.id === it.variant_id) ? it.variant_id : null,
      };
    });
}
