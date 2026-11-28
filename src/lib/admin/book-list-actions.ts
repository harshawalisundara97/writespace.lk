"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkPerm } from "@/lib/auth/guards";
import { hasSupabase } from "@/lib/env";
import { DEMO_MESSAGE } from "@/lib/validation/admin";
import { bookListSchema, normalizeBookListItems } from "@/lib/validation/book-list";

// Saved school book lists (TASK-NEXT-004c). Same shape as bundle-actions:
// products:write, service-role writes, audit row per change.

type Result = { ok: boolean; id?: string; error?: string };

const DUPLICATE = "A list for this school, grade and year already exists — edit that one instead.";

function revalidateLists() {
  revalidatePath("/admin/book-lists");
  revalidatePath("/book-list");
}

export async function saveBookList(raw: unknown): Promise<Result> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  const parsed = bookListSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid book list" };
  const l = parsed.data;
  const items = normalizeBookListItems(l.items);
  const db = createAdminClient();

  // Every chosen variant must belong to the product on the same line.
  const variantIds = Array.from(new Set(items.map((i) => i.variant_id).filter((v): v is string => !!v)));
  if (variantIds.length) {
    const { data: variants, error } = await db.from("product_variants").select("id, product_id").in("id", variantIds);
    if (error) return { ok: false, error: error.message };
    const owner = new Map((variants ?? []).map((v) => [v.id as string, v.product_id as string]));
    if (items.some((i) => i.variant_id && owner.get(i.variant_id) !== i.product_id)) {
      return { ok: false, error: "A selected variant doesn't belong to its product. Re-pick the variant." };
    }
  }

  const row = { school: l.school, grade: l.grade, academic_year: l.academic_year, notes: l.notes || null, status: l.status };
  let listId = l.id;
  if (listId) {
    const { error } = await db.from("school_book_lists").update(row).eq("id", listId);
    if (error) return { ok: false, error: error.code === "23505" ? DUPLICATE : error.message };
  } else {
    const { data, error } = await db.from("school_book_lists").insert(row).select("id").single();
    if (error || !data) return { ok: false, error: error?.code === "23505" ? DUPLICATE : error?.message ?? "Insert failed" };
    listId = data.id as string;
  }

  // Replace the lines: drop existing rows, re-insert in the given order.
  const { error: delErr } = await db.from("school_book_list_items").delete().eq("list_id", listId);
  if (delErr) return { ok: false, error: delErr.message };
  const { error: insErr } = await db.from("school_book_list_items").insert(items.map((it) => ({ list_id: listId, ...it })));
  if (insErr) return { ok: false, error: insErr.message };

  await db.from("audit_logs").insert({
    actor: ctx.userId,
    action: l.id ? "book_list.update" : "book_list.create",
    entity: "school_book_lists",
    entity_id: listId,
    after: { school: l.school, grade: l.grade, academic_year: l.academic_year, status: l.status, lines: items.length, matched: items.filter((i) => i.product_id).length },
  });

  revalidateLists();
  return { ok: true, id: listId };
}

export async function setBookListStatus(id: string, status: "draft" | "published"): Promise<Result> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  if (status !== "draft" && status !== "published") return { ok: false, error: "Invalid status" };
  const db = createAdminClient();
  const { error } = await db.from("school_book_lists").update({ status }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  await db.from("audit_logs").insert({ actor: perm.ctx.userId, action: "book_list.status", entity: "school_book_lists", entity_id: id, after: { status } });
  revalidateLists();
  return { ok: true };
}

export async function deleteBookList(id: string): Promise<Result> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  const db = createAdminClient();
  const { data: before } = await db.from("school_book_lists").select("school, grade, academic_year").eq("id", id).maybeSingle();
  // school_book_list_items rows cascade on delete (FK on list_id).
  const { error } = await db.from("school_book_lists").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  await db.from("audit_logs").insert({ actor: perm.ctx.userId, action: "book_list.delete", entity: "school_book_lists", entity_id: id, before });
  revalidateLists();
  return { ok: true };
}
