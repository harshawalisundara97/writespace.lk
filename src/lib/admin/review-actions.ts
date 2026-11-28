"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkPerm } from "@/lib/auth/guards";
import { hasSupabase } from "@/lib/env";
import { DEMO_MESSAGE } from "@/lib/validation/admin";
import { REVIEW_MEDIA_BUCKET } from "@/lib/reviews/media";

type Db = ReturnType<typeof createAdminClient>;

async function photoPaths(db: Db, reviewId: string): Promise<string[]> {
  const { data } = await db.from("review_media").select("path").eq("review_id", reviewId);
  return (data ?? []).map((m) => m.path as string);
}

// Photos are moderated together with their review (CUST-07): approving publishes them,
// hiding hides them, deleting removes them from Storage too.
export async function setReviewApproval(id: string, approved: boolean): Promise<{ ok: boolean; error?: string }> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  const db = createAdminClient();
  const { error } = await db.from("reviews").update({ is_approved: approved }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  await db.from("audit_logs").insert({
    actor: ctx.userId,
    action: approved ? "review.approve" : "review.unapprove",
    entity: "reviews",
    entity_id: id,
    after: { is_approved: approved, photos: (await photoPaths(db, id)).length },
  });
  revalidatePath("/admin/reviews");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteReview(id: string): Promise<{ ok: boolean; error?: string }> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  if (!hasSupabase()) return { ok: false, error: DEMO_MESSAGE };
  const db = createAdminClient();
  const paths = await photoPaths(db, id);
  const { error } = await db.from("reviews").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  // review_media rows cascade; also drop the files (plus any never-finalised uploads).
  const bucket = db.storage.from(REVIEW_MEDIA_BUCKET);
  const { data: stray } = await bucket.list(id, { limit: 20 });
  const all = [...new Set([...paths, ...(stray ?? []).map((o) => `${id}/${o.name}`)])];
  if (all.length) await bucket.remove(all);
  await db.from("audit_logs").insert({ actor: ctx.userId, action: "review.delete", entity: "reviews", entity_id: id, before: { photos: paths.length } });
  revalidatePath("/admin/reviews");
  revalidatePath("/", "layout");
  return { ok: true };
}
