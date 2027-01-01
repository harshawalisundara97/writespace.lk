"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkPerm } from "@/lib/auth/guards";
import { planCsv, type CsvIssue, type PlannedRow } from "@/lib/admin/csv-plan";
import { adjustStock } from "@/lib/admin/stock";

export interface CsvResult {
  ok: boolean;
  /** Rows (one per SKU) that created or changed something; with `check`, rows that would. */
  created: number;
  updated: number;
  issues: CsvIssue[];
  /** File rows with a Rs 0 price, which need `allowZeroPrice`. */
  zeroPrices: number[];
  error?: string;
}

type Variant = { id: string; sku: string; product_id: string; inventory: { on_hand: number; reserved: number } | null };

const isEmpty = (o: object) => Object.keys(o).length === 0;

// Upsert products + variants from CSV. Products keyed by slug, variants by SKU.
// Blank cells change nothing; bad cells are listed and skipped. `check` saves nothing.
export async function importProductsCsv(
  text: string, opts: { check?: boolean; allowZeroPrice?: boolean } = {},
): Promise<CsvResult> {
  const none = { created: 0, updated: 0, issues: [], zeroPrices: [] };
  const perm = await checkPerm("products:write");
  if (!perm.ok) return { ...perm, ...none };
  const ctx = perm.ctx;
  const plan = planCsv(text);
  if (plan.error) return { ok: false, ...none, error: plan.error };
  const db = createAdminClient();
  const issues = [...plan.issues];
  const flag = (r: PlannedRow, field: string, message: string) => { issues.push({ row: r.row, sku: r.sku, field, message }); };

  // What exists already.
  const products = new Map<string, string>();
  const variants = new Map<string, Variant>();
  for (let i = 0; i < plan.rows.length; i += 100) {
    const part = plan.rows.slice(i, i + 100);
    const [ps, vs] = await Promise.all([
      db.from("products").select("id,slug").in("slug", [...new Set(part.map((r) => r.slug))]),
      db.from("product_variants").select("id,sku,product_id,inventory(on_hand,reserved)").in("sku", part.map((r) => r.sku)),
    ]);
    const error = ps.error ?? vs.error;
    if (error) return { ok: false, ...none, error: error.message };
    for (const p of ps.data ?? []) products.set(p.slug as string, p.id as string);
    for (const v of (vs.data ?? []) as unknown as Variant[]) variants.set(v.sku, v);
  }

  // Checks that need the current data.
  const zeroPrices: number[] = [];
  const ready: PlannedRow[] = [];
  for (const r of plan.rows) {
    const existing = variants.get(r.sku);
    if (existing && existing.product_id !== products.get(r.slug)) {
      flag(r, "sku", "this SKU belongs to another product; check the slug");
      continue;
    }
    if (r.variant.price_minor === 0) {
      zeroPrices.push(r.row);
      if (!opts.allowZeroPrice) {
        delete r.variant.price_minor;
        flag(r, "price", "Rs 0 needs to be confirmed");
      }
    }
    if (!existing && r.variant.price_minor === undefined) {
      flag(r, "price", "a new SKU needs a valid price; this row was skipped");
      continue;
    }
    const inv = existing?.inventory;
    if (inv && r.stock !== undefined && r.stock < inv.reserved && r.stock < inv.on_hand) {
      flag(r, "stock", `can't go below the ${inv.reserved} held for open orders`);
      r.stock = undefined;
    }
    ready.push(r);
  }

  // Exports repeat the product's details on every variant row: the first row with a value wins,
  // so an edit there isn't undone by the unchanged rows below it.
  const details = new Map<string, Record<string, { value: string; row: number }>>();
  for (const r of ready) {
    const first = details.get(r.slug) ?? {};
    details.set(r.slug, first);
    for (const key of Object.keys(r.product) as (keyof PlannedRow["product"])[]) {
      const value = r.product[key]!;
      const used = first[key];
      if (!used) { first[key] = { value, row: r.row }; continue; }
      delete r.product[key];
      if (used.value !== value) flag(r, key, `differs from row ${used.row}, which was used`);
    }
  }

  const changes = (r: PlannedRow) => !isEmpty(r.product) || !isEmpty(r.variant) || r.stock !== undefined;
  let created = 0, updated = 0;
  for (const r of ready) {
    const existing = variants.get(r.sku);
    if (existing && !changes(r)) continue;
    if (!opts.check) {
      const error = await saveRow(r, existing);
      if (error) { flag(r, "row", error); continue; }
    }
    if (existing) updated++; else created++;
  }
  issues.sort((a, b) => a.row - b.row);
  if (opts.check) return { ok: true, created, updated, issues, zeroPrices };

  await db.from("audit_logs").insert({ actor: ctx.userId, action: "products.import", entity: "products", after: { created, updated, problems: issues.length } });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { ok: true, created, updated, issues, zeroPrices };

  /** Returns an error message, or null when everything in the row was saved. */
  async function saveRow(r: PlannedRow, existing: Variant | undefined): Promise<string | null> {
    let productId = products.get(r.slug);
    let newProduct = false;
    if (!productId) {
      const { data, error } = await db.from("products")
        .insert({ name: r.slug, age_group: "all", status: "draft", ...r.product, slug: r.slug }).select("id").single();
      if (error || !data) return error?.message ?? "could not create the product";
      productId = data.id as string;
      newProduct = true;
    } else if (!isEmpty(r.product)) {
      const { error } = await db.from("products").update(r.product).eq("id", productId);
      if (error) return error.message;
    }

    let variantId = existing?.id;
    if (!variantId) {
      const { data, error } = await db.from("product_variants").insert({ ...r.variant, product_id: productId, sku: r.sku }).select("id").single();
      if (error || !data) {
        if (newProduct) await db.from("products").delete().eq("id", productId);
        return error?.message ?? "could not create the SKU";
      }
      variantId = data.id as string;
      const { error: invErr } = await db.from("inventory").upsert({ variant_id: variantId }, { onConflict: "variant_id" });
      if (invErr) return `SKU created, but its stock record was not: ${invErr.message}`;
    } else if (!isEmpty(r.variant)) {
      const { error } = await db.from("product_variants").update(r.variant).eq("id", variantId);
      if (error) return error.message;
    }
    products.set(r.slug, productId);

    if (r.stock !== undefined) {
      const res = await adjustStock(db, [{ variant_id: variantId, set_to: r.stock }], ctx.userId, "CSV import");
      if (!res.ok) return `stock not changed, the rest of the row was saved: ${res.error}`;
    }
    return null;
  }
}
