import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { demoBookLists } from "@/lib/demo/data";
import type { SavedBookList } from "@/lib/booklist/saved";

// Admin reads of saved school book lists (TASK-NEXT-004c): service-role client,
// all statuses, newest academic year first.

const SELECT = "id, school, grade, academic_year, notes, status, created_at, updated_at, items:school_book_list_items(id, label, product_id, variant_id, quantity, position)";

export async function getAdminBookLists(): Promise<SavedBookList[]> {
  if (!hasSupabase()) return demoBookLists();
  const db = createAdminClient();
  const { data } = await db
    .from("school_book_lists")
    .select(SELECT)
    .order("academic_year", { ascending: false })
    .order("school")
    .order("grade");
  return ((data ?? []) as unknown as SavedBookList[]).map((l) => ({
    ...l,
    items: [...(l.items ?? [])].sort((a, b) => a.position - b.position),
  }));
}
