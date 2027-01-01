"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/admin/ui";
import { useToast } from "@/components/admin/toast";
import { adjustInventory } from "@/lib/admin/inventory-actions";
import { parseCount } from "@/lib/admin/number-input";
import type { InventoryRow } from "@/lib/admin/inventory";

/** `base` is the stock shown when typing began; only the difference is saved. */
type Edit = { value: string; base: number; reason: string };

export function InventoryTable({ rows }: { rows: InventoryRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  if (rows.length === 0) return <EmptyState title="No inventory yet" hint="Add products with variants to track stock." />;

  function save(r: InventoryRow) {
    const edit = edits[r.variant_id];
    if (!edit) { toast("No change", "info"); return; }
    const next = parseCount(edit.value);
    if (!next.ok) { toast(`Stock: ${next.error}`, "error"); return; }
    if (next.value === edit.base) { toast("No change", "info"); return; }
    if (!edit.reason.trim()) { toast("Enter a reason for the change", "error"); return; }
    setSavingId(r.variant_id);
    start(async () => {
      const res = await adjustInventory(r.variant_id, next.value - edit.base, edit.reason);
      setSavingId(null);
      if (res.ok) {
        toast(`Stock is now ${res.onHand}`);
        setEdits((s) => { const rest = { ...s }; delete rest[r.variant_id]; return rest; });
        router.refresh();
      }
      else toast(res.error ?? "Could not update", "error");
    });
  }

  function edit(r: InventoryRow, patch: Partial<Edit>) {
    setEdits((s) => ({ ...s, [r.variant_id]: { ...(s[r.variant_id] ?? { value: String(r.on_hand), base: r.on_hand, reason: "" }), ...patch } }));
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-paper-2 text-left text-ink-soft">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 text-right font-medium">Available</th>
              <th className="px-4 py-3 text-right font-medium">Reserved</th>
              <th className="px-4 py-3 text-right font-medium">On hand</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const available = r.on_hand - r.reserved;
              const low = available <= r.low_stock_threshold;
              return (
                <tr key={r.variant_id} className="border-t border-line">
                  <td className="px-4 py-3">{r.product_name}{r.variant_name && <span className="text-ink-soft"> · {r.variant_name}</span>}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-soft">{r.sku}</td>
                  <td className="px-4 py-3 text-right">{low ? <Badge tone="warning">{available}</Badge> : available}</td>
                  <td className="px-4 py-3 text-right text-ink-soft">{r.reserved}</td>
                  <td className="px-4 py-3 text-right">
                    <input type="number" min={0} aria-label={`On hand for ${r.sku}`} value={edits[r.variant_id]?.value ?? String(r.on_hand)}
                      onChange={(e) => edit(r, { value: e.target.value })}
                      className="h-9 w-20 rounded-lg border border-line bg-paper px-2 text-right outline-none focus:ring-2 focus:ring-brand/30" />
                    {edits[r.variant_id] && (
                      <input maxLength={200} placeholder="Reason" aria-label={`Reason for ${r.sku}`} value={edits[r.variant_id].reason}
                        onChange={(e) => edit(r, { reason: e.target.value })}
                        className="mt-2 block h-9 w-32 rounded-lg border border-line bg-paper px-2 outline-none focus:ring-2 focus:ring-brand/30" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" disabled={pending && savingId === r.variant_id} onClick={() => save(r)}>
                      {pending && savingId === r.variant_id ? "…" : "Save"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
