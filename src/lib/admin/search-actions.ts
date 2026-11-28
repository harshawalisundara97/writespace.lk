"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkPerm } from "@/lib/auth/guards";
import { hasSupabase } from "@/lib/env";
import { normalizeTerm } from "@/lib/search/expand";
import { type ActionResult, DEMO_MESSAGE, dbErrorMessage, idSchema, parseInput } from "@/lib/validation/admin";

const word = z.string().transform(normalizeTerm).pipe(z.string().min(1, "Enter a word").max(60, "Keep it under 60 characters"));

const synonymSchema = z.object({
  id: idSchema.optional(),
  term: word,
  alternatives: z.array(z.string()).transform((a) => Array.from(new Set(a.map(normalizeTerm).filter(Boolean))))
    .pipe(z.array(z.string().max(60)).min(1, "Add at least one alternative").max(10, "At most 10 alternatives")),
}).refine((s) => !s.alternatives.includes(s.term), { message: "An alternative can't be the same as the word", path: ["alternatives"] });

const missSchema = z.string().transform(normalizeTerm).pipe(z.string().min(1).max(80));

function revalidate() {
  revalidatePath("/admin/search");
  revalidatePath("/products");
}

/** Create or update a synonym. Clears the matching zero-result entry, if any. */
export async function saveSynonym(raw: unknown): Promise<ActionResult> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const parsed = parseInput(synonymSchema, raw, "Invalid synonym");
  if (!parsed.ok) return parsed;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  const s = parsed.data;
  const db = createAdminClient();
  const row = { term: s.term, alternatives: s.alternatives };
  const res = s.id
    ? await db.from("search_synonyms").update(row).eq("id", s.id).select("id").single()
    : await db.from("search_synonyms").insert(row).select("id").single();
  if (res.error) return { ok: false, error: res.error.code === "23505" ? "That word already has synonyms — edit it instead" : dbErrorMessage(res.error) };
  await db.from("search_misses").delete().eq("term", s.term);
  await db.from("audit_logs").insert({
    actor: perm.ctx.userId, action: s.id ? "search_synonym.update" : "search_synonym.create",
    entity: "search_synonyms", entity_id: res.data.id, after: row,
  });
  revalidate();
  return { ok: true, id: res.data.id };
}

export async function deleteSynonym(id: unknown): Promise<ActionResult> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const parsed = parseInput(idSchema, id);
  if (!parsed.ok) return parsed;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  const db = createAdminClient();
  const { error } = await db.from("search_synonyms").delete().eq("id", parsed.data);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await db.from("audit_logs").insert({ actor: perm.ctx.userId, action: "search_synonym.delete", entity: "search_synonyms", entity_id: parsed.data });
  revalidate();
  return { ok: true };
}

/** Remove a zero-result entry (e.g. after adding the product, or if it's junk). */
export async function dismissSearchMiss(term: unknown): Promise<ActionResult> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const parsed = parseInput(missSchema, term, "Invalid term");
  if (!parsed.ok) return parsed;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  const db = createAdminClient();
  const { error } = await db.from("search_misses").delete().eq("term", parsed.data);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await db.from("audit_logs").insert({ actor: perm.ctx.userId, action: "search_miss.dismiss", entity: "search_misses", entity_id: parsed.data });
  revalidate();
  return { ok: true };
}
