"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { importProductsCsv, type CsvResult } from "@/lib/admin/csv-actions";
import { useToast } from "@/components/admin/toast";

export function CsvTools() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [result, setResult] = useState<CsvResult | null>(null);
  const [done, setDone] = useState(false);
  const [allowZero, setAllowZero] = useState(false);

  function run(f: { name: string; text: string }, check: boolean) {
    start(async () => {
      const res = await importProductsCsv(f.text, { check, allowZeroPrice: allowZero && !check });
      if (!res.ok) { toast(res.error ?? "Import failed", "error"); return; }
      setFile(f);
      setResult(res);
      setDone(!check);
      if (!check) { toast(`Imported: ${res.created} created, ${res.updated} updated`); router.refresh(); }
    });
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const picked = input.files?.[0];
    if (!picked) return;
    const text = await picked.text();
    input.value = "";
    setResult(null);
    setAllowZero(false);
    run({ name: picked.name, text }, true);
  }

  const nothing = result && result.created + result.updated === 0 && !result.zeroPrices.length;

  return (
    <div className="relative flex flex-wrap items-center gap-3">
      <a href="/api/admin/products/export"><Button variant="outline" size="sm"><Download className="h-4 w-4" /> Export CSV</Button></a>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-sm hover:bg-paper-2">
        <Upload className="h-4 w-4" /> {pending ? "Working…" : "Import CSV"}
        <input type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} disabled={pending} />
      </label>

      {file && result && (
        <div role="dialog" aria-label="CSV import" className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4">
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col gap-4 rounded-2xl border border-line bg-paper p-5 text-sm">
            <div>
              <h2 className="text-base font-medium">{done ? "Import finished" : "Check before importing"}</h2>
              <p className="text-ink-soft">{file.name}</p>
            </div>
            <p>
              {done ? "Saved" : "Will save"}: <strong>{result.created}</strong> new and <strong>{result.updated}</strong> changed rows.
              {result.issues.length > 0 && <> Problems: <strong>{result.issues.length}</strong>.</>}
            </p>
            {!done && (
              <p className="text-ink-soft">
                Blank cells change nothing. Cells with a problem are skipped. A stock number sets the exact count, replacing any
                sales since you exported, so leave stock blank unless you have counted it.
              </p>
            )}
            {result.issues.length > 0 && (
              <ul className="min-h-0 space-y-1 overflow-y-auto rounded-xl border border-line p-3">
                {result.issues.map((p, i) => (
                  <li key={i}><strong>Row {p.row}</strong>{p.sku && ` · ${p.sku}`} · {p.field}: {p.message}</li>
                ))}
              </ul>
            )}
            {!done && result.zeroPrices.length > 0 && (
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={allowZero} onChange={(e) => setAllowZero(e.target.checked)} />
                <span>Save the Rs 0 prices (file rows: {result.zeroPrices.join(", ")}). Customers could order these for free.</span>
              </label>
            )}
            <div className="flex justify-end gap-3">
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => setResult(null)}>{done ? "Close" : "Cancel"}</Button>
              {!done && <Button size="sm" disabled={pending || Boolean(nothing)} onClick={() => run(file, false)}>{pending ? "Importing…" : "Import"}</Button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
