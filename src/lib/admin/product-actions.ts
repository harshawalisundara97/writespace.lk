"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { adjustStock, type StockItem } from "@/lib/admin/stock";
import { checkPerm } from "@/lib/auth/guards";
import { productSchema } from "@/lib/validation/product";
import { normalizeTiers } from "@/lib/catalog/pricing-tiers";

export async function saveProduct(
  raw: unknown, opts: { allowZeroPrice?: boolean } = {},
): Promise<{ ok: boolean; id?: string; error?: string; needsZeroPriceConfirm?: boolean }> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid product" };
  const p = parsed.data;
  const free = p.variants.filter((v) => v.price_minor === 0).map((v) => v.sku);
  if (free.length && !opts.allowZeroPrice) {
    return { ok: false, needsZeroPriceConfirm: true, error: `Price is Rs 0 for ${free.join(", ")}` };
  }
  const db = createAdminClient();

  const productRow = {
    name: p.name, slug: p.slug, description: p.description || null, brand: p.brand || null,
    category_id: p.category_id ?? null, age_group: p.age_group, status: p.status,
    images: p.images, specs: p.specs, price_tiers: normalizeTiers(p.price_tiers),
    // Search text is written only when sent; the form has no fields for it.
    ...(p.seo_title !== undefined ? { seo_title: p.seo_title || null } : {}),
    ...(p.seo_description !== undefined ? { seo_description: p.seo_description || null } : {}),
  };

  let productId = p.id;
  if (productId) {
    const { error } = await db.from("products").update(productRow).eq("id", productId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { data, error } = await db.from("products").insert(productRow).select("id").single();
    if (error || !data) return { ok: false, error: error?.message ?? "Insert failed" };
    productId = data.id as string;
  }

  // On failure, undo the rows added here so that pressing Save again works.
  const added: string[] = [];
  const fail = async (what: string, message: string) => {
    if (!p.id) await db.from("products").delete().eq("id", productId);
    else if (added.length) await db.from("product_variants").delete().in("id", added);
    return { ok: false, error: `${what}: ${message}.${p.id ? " Other changes may have been saved; check and save again." : " The product was not created."}` };
  };

  const keepIds: string[] = [];
  const stock: StockItem[] = [];
  for (const v of p.variants) {
    const variantRow = {
      product_id: productId, sku: v.sku, name: v.name || null,
      price_minor: v.price_minor, compare_at_minor: v.compare_at_minor ?? null, is_active: v.is_active,
    };
    const { data, error } = v.id
      ? await db.from("product_variants").update(variantRow).eq("id", v.id).eq("product_id", productId).select("id").maybeSingle()
      : await db.from("product_variants").insert(variantRow).select("id").single();
    if (error || !data) return fail(v.sku, error?.message ?? "this variant no longer exists");
    const variantId = data.id as string;
    if (!v.id) added.push(variantId);
    keepIds.push(variantId);
    const { error: lowErr } = await db.from("inventory").upsert(
      { variant_id: variantId, low_stock_threshold: v.low_stock_threshold },
      { onConflict: "variant_id" },
    );
    if (lowErr) return fail(v.sku, lowErr.message);
    if (v.stock_change) stock.push({ variant_id: variantId, change: v.stock_change });
  }
  // Delete removed variants (and their inventory via cascade).
  const { error: delErr } = await db.from("product_variants").delete().eq("product_id", productId).not("id", "in", `(${keepIds.join(",")})`);
  if (delErr) return fail("Removed variants", delErr.message);

  // Stock goes last, in one step, so a retry after any earlier error can't apply it twice.
  const stocked = await adjustStock(db, stock, ctx.userId, "Product page edit");
  if (!stocked.ok) return fail("Stock", stocked.error);

  await db.from("audit_logs").insert({
    actor: ctx.userId, action: p.id ? "product.update" : "product.create",
    entity: "products", entity_id: productId, after: { name: p.name, status: p.status },
  });

  revalidatePath("/admin/products");
  revalidatePath("/products");
  if (p.status === "published") revalidatePath(`/products/${p.slug}`);
  return { ok: true, id: productId };
}

export async function setProductStatus(id: string, status: "draft" | "published"): Promise<{ ok: boolean; error?: string }> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  const db = createAdminClient();
  await db.from("products").update({ status }).eq("id", id);
  await db.from("audit_logs").insert({ actor: ctx.userId, action: "product.status", entity: "products", entity_id: id, after: { status } });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<{ ok: boolean; error?: string }> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  const db = createAdminClient();
  await db.from("products").delete().eq("id", id);
  await db.from("audit_logs").insert({ actor: ctx.userId, action: "product.delete", entity: "products", entity_id: id });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { ok: true };
}

// Upload an image to the public product-images bucket; returns its public URL.
export async function uploadProductImage(formData: FormData): Promise<{ ok: boolean; url?: string; error?: string }> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "No file" };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "Max 5MB" };
  const db = createAdminClient();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from("product-images").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { ok: false, error: error.message };
  const { data } = db.storage.from("product-images").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export async function bulkProductAction(ids: string[], action: "publish" | "draft" | "delete"): Promise<{ ok: boolean; error?: string }> {
  const perm = await checkPerm("products:write");
  if (!perm.ok) return perm;
  const ctx = perm.ctx;
  if (ids.length === 0) return { ok: false, error: "Nothing selected" };
  const db = createAdminClient();
  if (action === "delete") {
    const { error } = await db.from("products").delete().in("id", ids);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await db.from("products").update({ status: action === "publish" ? "published" : "draft" }).in("id", ids);
    if (error) return { ok: false, error: error.message };
  }
  await db.from("audit_logs").insert({ actor: ctx.userId, action: `product.bulk_${action}`, entity: "products", after: { count: ids.length } });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { ok: true };
}
