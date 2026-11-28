import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import { demoBookLists } from "@/lib/demo/data";
import type { BookListOption, SavedBookList } from "@/lib/booklist/saved";

// Storefront reads of saved school book lists (TASK-NEXT-004d). Published only:
// RLS already hides drafts from shoppers, the explicit filter keeps staff (who
// may read drafts) seeing the same picker as everyone else.

const ITEMS = "items:school_book_list_items(id, label, product_id, variant_id, quantity, position)";

export async function getPublishedBookListOptions(): Promise<BookListOption[]> {
  const toOption = (l: Pick<SavedBookList, "id" | "school" | "grade" | "academic_year">, lines: number): BookListOption =>
    ({ id: l.id, school: l.school, grade: l.grade, academic_year: l.academic_year, lines });
  if (!hasSupabase()) return demoBookLists().filter((l) => l.status === "published").map((l) => toOption(l, l.items.length));
  const supabase = await createClient();
  const { data } = await supabase
    .from("school_book_lists")
    .select("id, school, grade, academic_year, items:school_book_list_items(count)")
    .eq("status", "published");
  return ((data ?? []) as unknown as (SavedBookList & { items: { count: number }[] })[])
    .map((l) => toOption(l, l.items?.[0]?.count ?? 0));
}

export type PublicBookList = Omit<SavedBookList, "notes" | "created_at" | "updated_at">;

/** One published list with its lines. Staff-only notes are not selected. */
export async function getPublishedBookList(id: string): Promise<PublicBookList | null> {
  if (!hasSupabase()) {
    const l = demoBookLists().find((x) => x.id === id && x.status === "published");
    return l ? { id: l.id, school: l.school, grade: l.grade, academic_year: l.academic_year, status: l.status, items: l.items } : null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("school_book_lists")
    .select(`id, school, grade, academic_year, status, ${ITEMS}`)
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  return (data as unknown as PublicBookList | null) ?? null;
}
