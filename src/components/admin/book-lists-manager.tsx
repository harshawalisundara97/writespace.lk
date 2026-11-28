"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, Eye, EyeOff, Wand2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/admin/ui";
import { useToast } from "@/components/admin/toast";
import { ProductSearchPicker } from "@/components/admin/product-search-picker";
import { matchBookList } from "@/lib/booklist/actions";
import { saveBookList, deleteBookList, setBookListStatus } from "@/lib/admin/book-list-actions";
import { defaultAcademicYear, draftsFromMatches, matchedCount, type BookListItemDraft, type SavedBookList } from "@/lib/booklist/saved";
import type { ProductStatus, ProductWithVariants } from "@/lib/types";

type ListDraft = {
  id?: string;
  school: string;
  grade: string;
  academic_year: string;
  notes: string;
  status: ProductStatus;
  paste: string;
  items: BookListItemDraft[];
};

const NO_EXCLUDES: ReadonlySet<string> = new Set();
const fmt = (minor: number) => `LKR ${(minor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

export function BookListsManager({ lists, products }: { lists: SavedBookList[]; products: ProductWithVariants[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [matching, startMatch] = useTransition();
  const [draft, setDraft] = useState<ListDraft | null>(null);

  const productById = (id: string) => products.find((p) => p.id === id);

  function openNew() {
    setDraft({ school: "", grade: "", academic_year: String(defaultAcademicYear()), notes: "", status: "draft", paste: "", items: [] });
  }
  function openEdit(l: SavedBookList) {
    setDraft({
      id: l.id, school: l.school, grade: l.grade, academic_year: String(l.academic_year), notes: l.notes ?? "", status: l.status, paste: "",
      items: l.items.map((i) => ({ label: i.label, product_id: i.product_id ?? "", variant_id: i.variant_id ?? "", quantity: String(i.quantity) })),
    });
  }
  function copyAsNew(l: SavedBookList) {
    openEdit(l);
    setDraft((d) => d && { ...d, id: undefined, academic_year: String(l.academic_year + 1), status: "draft" });
  }

  function match() {
    if (!draft?.paste.trim()) return;
    const text = draft.paste;
    startMatch(async () => {
      const res = await matchBookList(text);
      if (!res.ok) { toast(res.error, "error"); return; }
      const rows = draftsFromMatches(res.lines);
      setDraft((d) => d && { ...d, paste: "", items: [...d.items, ...rows] });
      toast(`Matched ${rows.filter((r) => r.product_id).length} of ${rows.length} lines — check them before saving`);
    });
  }

  function save() {
    if (!draft) return;
    start(async () => {
      const res = await saveBookList({
        id: draft.id,
        school: draft.school,
        grade: draft.grade,
        academic_year: Number(draft.academic_year),
        notes: draft.notes,
        status: draft.status,
        items: draft.items.map((i) => ({
          label: i.label,
          product_id: i.product_id || null,
          variant_id: i.variant_id || null,
          quantity: Number(i.quantity || 1),
        })),
      });
      if (res.ok) { setDraft(null); router.refresh(); toast("Book list saved"); }
      else toast(res.error ?? "Failed", "error");
    });
  }

  function del(l: SavedBookList) {
    if (!window.confirm(`Delete the ${l.school} ${l.grade} (${l.academic_year}) list? This can't be undone.`)) return;
    start(async () => {
      const r = await deleteBookList(l.id);
      if (!r.ok) return toast(r.error ?? "Failed", "error");
      router.refresh();
      toast("Book list deleted");
    });
  }
  function toggleStatus(l: SavedBookList) {
    const next: ProductStatus = l.status === "published" ? "draft" : "published";
    start(async () => {
      const r = await setBookListStatus(l.id, next);
      if (!r.ok) return toast(r.error ?? "Failed", "error");
      router.refresh();
      toast(next === "published" ? "Published" : "Moved to draft");
    });
  }

  function setItem(idx: number, patch: Partial<BookListItemDraft>) {
    setDraft((d) => d && { ...d, items: d.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)) });
  }
  function removeItem(idx: number) {
    setDraft((d) => d && { ...d, items: d.items.filter((_, i) => i !== idx) });
  }
  function addItem() {
    setDraft((d) => d && { ...d, items: [...d.items, { label: "", product_id: "", variant_id: "", quantity: "1" }] });
  }

  const unmatched = draft ? draft.items.filter((i) => !i.product_id).length : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Saved lists ({lists.length})</h2>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> New list</Button>
      </div>

      {lists.length === 0 ? (
        <EmptyState title="No school lists yet" hint="Paste a school's stationery list to save it for a grade and year." action={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> New list</Button>} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-paper-2 text-left text-ink-soft">
              <tr><th className="px-4 py-2">School</th><th className="px-4 py-2">Grade</th><th className="px-4 py-2">Year</th><th className="px-4 py-2">Lines</th><th className="px-4 py-2">Status</th><th /></tr>
            </thead>
            <tbody>
              {lists.map((l) => {
                const matched = matchedCount(l.items);
                return (
                  <tr key={l.id} className="border-t border-line">
                    <td className="px-4 py-2 font-medium">{l.school}</td>
                    <td className="px-4 py-2 text-ink-soft">{l.grade}</td>
                    <td className="px-4 py-2 tabular-nums text-ink-soft">{l.academic_year}</td>
                    <td className="px-4 py-2 text-ink-soft">
                      {l.items.length}
                      {matched < l.items.length && <span className="ml-2 text-xs text-accent">{l.items.length - matched} not matched</span>}
                    </td>
                    <td className="px-4 py-2"><Badge tone={l.status === "published" ? "success" : "neutral"}>{l.status}</Badge></td>
                    <td className="whitespace-nowrap px-4 py-2 text-right">
                      <button className="mr-3 text-xs text-ink-soft hover:text-ink" title="Copy to a new list for next year" onClick={() => copyAsNew(l)}>Copy</button>
                      <button className="mr-3 text-ink-soft hover:text-ink" title={l.status === "published" ? "Move to draft" : "Publish"} aria-label={l.status === "published" ? "Move to draft" : "Publish"} onClick={() => toggleStatus(l)} disabled={pending}>{l.status === "published" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                      <button className="mr-3 text-ink-soft hover:text-ink" title="Edit" aria-label="Edit" onClick={() => openEdit(l)}><Pencil className="h-4 w-4" /></button>
                      <button className="text-ink-soft hover:text-accent" title="Delete" aria-label="Delete" onClick={() => del(l)} disabled={pending}><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {draft && (
        <div className="rounded-2xl border border-line p-5">
          <h3 className="mb-4 font-display text-lg font-semibold">{draft.id ? "Edit book list" : "New book list"}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Inp label="School" value={draft.school} onChange={(v) => setDraft({ ...draft, school: v })} />
            <Inp label="Grade" value={draft.grade} onChange={(v) => setDraft({ ...draft, grade: v })} placeholder="e.g. Grade 3" />
            <Inp label="Academic year" value={draft.academic_year} onChange={(v) => setDraft({ ...draft, academic_year: v })} type="number" />
            <label className="block"><span className="mb-1 block text-sm text-ink-soft">Status</span>
              <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as ProductStatus })} className="h-11 w-full rounded-xl border border-line bg-paper px-3">
                <option value="draft">Draft (staff only)</option><option value="published">Published</option>
              </select>
            </label>
            <label className="block sm:col-span-2"><span className="mb-1 block text-sm text-ink-soft">Notes (optional, staff only)</span>
              <textarea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={2} maxLength={1000} className="w-full rounded-xl border border-line bg-paper px-3 py-2" />
            </label>
          </div>

          <div className="mt-6 rounded-xl bg-paper-2 p-4">
            <label className="block"><span className="mb-1 block text-sm font-medium">Paste the school&apos;s list</span>
              <textarea value={draft.paste} onChange={(e) => setDraft({ ...draft, paste: e.target.value })} rows={5} placeholder={"One item per line, e.g.\nCR books 80 pages x 6\n2 HB pencils\nCrayons 24 colours"} className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm" />
            </label>
            <Button size="sm" className="mt-2" onClick={match} disabled={matching || !draft.paste.trim()}><Wand2 className="h-4 w-4" /> {matching ? "Matching…" : "Match products"}</Button>
            <p className="mt-1 text-xs text-ink-soft">Matched lines are added below the existing ones.</p>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium">
                Lines ({draft.items.length}){unmatched > 0 && <span className="ml-2 text-xs font-normal text-accent">{unmatched} not matched — saved as text only</span>}
              </span>
              <Button size="sm" variant="ghost" onClick={addItem}><Plus className="h-4 w-4" /> Add line</Button>
            </div>
            {draft.items.length === 0 && <p className="rounded-xl border border-dashed border-line px-3 py-3 text-sm text-ink-soft">Paste the list above, or add lines one by one.</p>}
            <div className="space-y-3">
              {draft.items.map((it, idx) => {
                const p = it.product_id ? productById(it.product_id) : undefined;
                const v = p?.product_variants.find((x) => x.id === it.variant_id) ?? p?.product_variants[0];
                return (
                  <div key={idx} className="grid gap-2 rounded-xl border border-line p-3 md:grid-cols-[1.2fr_1.4fr_1fr_5rem_auto] md:items-end md:border-0 md:p-0">
                    <Inp small label="School's wording" value={it.label} onChange={(val) => setItem(idx, { label: val })} />
                    <div><span className="mb-1 block text-xs text-ink-soft">Product {!it.product_id && <Badge tone="warning" className="ml-1">Not matched</Badge>}</span>
                      <div className="flex gap-1">
                        <div className="flex-1"><ProductSearchPicker products={products} value={it.product_id} excludeIds={NO_EXCLUDES} onChange={(id) => setItem(idx, { product_id: id, variant_id: "" })} /></div>
                        {it.product_id && <button className="px-1 text-ink-soft hover:text-accent" title="Unlink product" aria-label="Unlink product" onClick={() => setItem(idx, { product_id: "", variant_id: "" })}><Unlink className="h-4 w-4" /></button>}
                      </div>
                    </div>
                    <label className="block"><span className="mb-1 block text-xs text-ink-soft">Variant</span>
                      <select value={it.variant_id} onChange={(e) => setItem(idx, { variant_id: e.target.value })} className="h-10 w-full rounded-xl border border-line bg-paper px-2 text-sm" disabled={!p}>
                        <option value="">First / default</option>
                        {p?.product_variants.map((x) => <option key={x.id} value={x.id}>{x.name ?? x.sku} — {fmt(x.price_minor)}</option>)}
                      </select>
                    </label>
                    <Inp small label="Qty" value={it.quantity} onChange={(val) => setItem(idx, { quantity: val })} type="number" />
                    <div className="flex items-center justify-between gap-2 md:justify-end">
                      {v && <span className="text-xs tabular-nums text-ink-soft">{fmt(v.price_minor * Number(it.quantity || 1))}</span>}
                      <button className="p-2 text-ink-soft hover:text-accent" title="Remove line" aria-label="Remove line" onClick={() => removeItem(idx)}><X className="h-4 w-4" /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex gap-2">
            <Button size="sm" onClick={save} disabled={pending || matching}>Save list</Button>
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Inp({ label, value, onChange, type = "text", placeholder, small }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; small?: boolean }) {
  return (
    <label className="block">
      <span className={small ? "mb-1 block text-xs text-ink-soft" : "mb-1 block text-sm text-ink-soft"}>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} min={type === "number" ? 1 : undefined}
        className={small ? "h-10 w-full rounded-xl border border-line bg-paper px-2 text-sm" : "h-11 w-full rounded-xl border border-line bg-paper px-3"} />
    </label>
  );
}
