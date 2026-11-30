"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/admin/ui";
import { useToast } from "@/components/admin/toast";
import { deleteSynonym, dismissSearchMiss, saveSynonym } from "@/lib/admin/search-actions";
import type { SearchMiss } from "@/lib/admin/search-queries";
import { LK_TIME_ZONE } from "@/lib/format/date";

type Synonym = { id: string; term: string; alternatives: string[] };
type Draft = { id?: string; term: string; alternatives: string };

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-LK", { day: "numeric", month: "short", timeZone: LK_TIME_ZONE });

export function SearchInsights({ misses, synonyms }: { misses: SearchMiss[]; synonyms: Synonym[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState("");

  const shown = filter.trim()
    ? synonyms.filter((s) => (s.term + " " + s.alternatives.join(" ")).toLowerCase().includes(filter.trim().toLowerCase()))
    : synonyms;

  function save() {
    if (!draft) return;
    start(async () => {
      const res = await saveSynonym({ id: draft.id, term: draft.term, alternatives: draft.alternatives.split(",") });
      if (res.ok) { setDraft(null); router.refresh(); toast("Synonym saved"); } else toast(res.error ?? "Failed", "error");
    });
  }
  function remove(id: string) {
    start(async () => { const r = await deleteSynonym(id); if (r.ok) { router.refresh(); toast("Synonym deleted"); } else toast(r.error ?? "Failed", "error"); });
  }
  function dismiss(term: string) {
    start(async () => { const r = await dismissSearchMiss(term); if (r.ok) { router.refresh(); toast("Removed"); } else toast(r.error ?? "Failed", "error"); });
  }

  return (
    <div className="grid gap-10 xl:grid-cols-2">
      {/* Zero-result searches */}
      <section className="min-w-0">
        <h2 className="font-display text-xl font-semibold">Searches with no results</h2>
        <p className="mt-1 text-sm text-ink-soft">Add a synonym that points the word at products you sell, or dismiss it once you&apos;ve stocked the item.</p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-line">
          {misses.length === 0 ? (
            <EmptyState icon={<SearchX className="h-6 w-6" />} title="No missed searches yet" hint="Searches that find nothing will appear here." />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-paper-2 text-left text-ink-soft"><tr><th className="px-4 py-2">Search</th><th className="px-4 py-2 text-right">Times</th><th className="px-4 py-2">Last</th><th /></tr></thead>
              <tbody>
                {misses.map((m) => (
                  <tr key={m.term} className="border-t border-line">
                    <td className="px-4 py-2 font-medium">{m.term}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{m.count}</td>
                    <td className="px-4 py-2 text-ink-soft">{fmtDate(m.last_seen)}</td>
                    <td className="whitespace-nowrap px-4 py-2 text-right">
                      <button disabled={pending} className="mr-3 text-sm text-brand hover:underline" onClick={() => setDraft({ term: m.term, alternatives: "" })}>Add synonym</button>
                      <button disabled={pending} aria-label={`Dismiss ${m.term}`} className="text-ink-soft hover:text-accent" onClick={() => dismiss(m.term)}><X className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Synonyms */}
      <section className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Synonyms <span className="text-base font-normal text-ink-soft">({synonyms.length})</span></h2>
          <Button size="sm" onClick={() => setDraft({ term: "", alternatives: "" })}><Plus className="h-4 w-4" /> New synonym</Button>
        </div>
        <p className="mt-1 text-sm text-ink-soft">When a search contains the word, results for each alternative are included too.</p>
        <input
          value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter synonyms…" aria-label="Filter synonyms"
          className="mt-3 h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm"
        />
        <div className="mt-3 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-paper-2 text-left text-ink-soft"><tr><th className="px-4 py-2">Word</th><th className="px-4 py-2">Also searches</th><th /></tr></thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="px-4 py-2 font-medium">{s.term}</td>
                  <td className="px-4 py-2"><div className="flex flex-wrap gap-1">{s.alternatives.map((a) => <Badge key={a} tone="info" className="normal-case">{a}</Badge>)}</div></td>
                  <td className="whitespace-nowrap px-4 py-2 text-right">
                    <button aria-label={`Edit ${s.term}`} className="mr-3 text-ink-soft hover:text-ink" onClick={() => setDraft({ id: s.id, term: s.term, alternatives: s.alternatives.join(", ") })}><Pencil className="h-4 w-4" /></button>
                    <button disabled={pending} aria-label={`Delete ${s.term}`} className="text-ink-soft hover:text-accent" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center text-ink-soft">No synonyms match.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {draft && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={draft.id ? "Edit synonym" : "New synonym"}>
          <div className="w-full max-w-md rounded-2xl bg-paper p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold">{draft.id ? "Edit synonym" : "New synonym"}</h3>
            <label className="mt-4 block text-sm font-medium">Word shoppers type
              <input value={draft.term} onChange={(e) => setDraft({ ...draft, term: e.target.value })} placeholder="e.g. cr book" className="mt-1 h-11 w-full rounded-xl border border-line bg-paper px-3 font-normal" />
            </label>
            <label className="mt-4 block text-sm font-medium">Also search for (comma-separated)
              <input value={draft.alternatives} onChange={(e) => setDraft({ ...draft, alternatives: e.target.value })} placeholder="e.g. notebook, exercise book" className="mt-1 h-11 w-full rounded-xl border border-line bg-paper px-3 font-normal" />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button onClick={save} disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
