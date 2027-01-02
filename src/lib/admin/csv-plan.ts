// Reads a product CSV into planned changes plus a list of problems. Nothing is saved here.
// A blank cell means "no change"; a bad cell is listed and skipped (WS-004).
import { parseCount, parsePrice } from "@/lib/admin/number-input";

export interface CsvIssue { row: number; sku: string; field: string; message: string }

export interface PlannedRow {
  /** Line in the file, counting the header as 1. */
  row: number;
  slug: string;
  sku: string;
  product: { name?: string; brand?: string; age_group?: string; status?: string };
  variant: { name?: string; price_minor?: number; compare_at_minor?: number };
  /** Exact new stock count. */
  stock?: number;
}

const AGE_GROUPS = ["kids", "adults", "all"];
const STATUSES = ["draft", "published"];

function parseCells(text: string): { row: number; cells: string[] }[] {
  const out: { row: number; cells: string[] }[] = [];
  let cells: string[] = [], cur = "", inQ = false, line = 1, start = 1;
  const endRow = () => {
    cells.push(cur);
    if (cells.some((c) => c.trim())) out.push({ row: start, cells });
    cells = []; cur = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\n") line++;
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") { cells.push(cur); cur = ""; }
    else if (c === "\n") { endRow(); start = line; }
    else if (c !== "\r") cur += c;
  }
  endRow();
  return out;
}

export function planCsv(text: string): { rows: PlannedRow[]; issues: CsvIssue[]; error?: string } {
  const lines = parseCells(text.replace(/^\uFEFF/, ""));
  const headers = (lines[0]?.cells ?? []).map((h) => h.trim().toLowerCase());
  if (!headers.includes("slug") || !headers.includes("sku")) {
    return { rows: [], issues: [], error: "The file needs slug and sku columns. Export the products to get the right format." };
  }
  if (lines.length < 2) return { rows: [], issues: [], error: "No rows found" };

  const rows: PlannedRow[] = [];
  const issues: CsvIssue[] = [];
  const seen = new Set<string>();
  for (const { row, cells } of lines.slice(1)) {
    const get = (h: string) => (cells[headers.indexOf(h)] ?? "").trim();
    const slug = get("slug"), sku = get("sku");
    const issue = (field: string, message: string) => { issues.push({ row, sku, field, message }); };
    if (!/^[a-z0-9-]{2,200}$/.test(slug)) { issue("slug", slug ? `"${slug}" is not a valid slug` : "slug is blank"); continue; }
    if (!sku) { issue("sku", "SKU is blank"); continue; }
    if (seen.has(sku)) { issue("sku", "SKU appears earlier in the file; this row was skipped"); continue; }
    seen.add(sku);

    const number = (field: string, parse: typeof parsePrice) => {
      const raw = get(field);
      if (!raw) return undefined;
      const r = parse(raw);
      if (r.ok) return r.value;
      issue(field, r.error);
    };
    const choice = (field: string, allowed: string[]) => {
      const raw = get(field);
      if (!raw) return undefined;
      if (allowed.includes(raw)) return raw;
      issue(field, `"${raw}" is not one of: ${allowed.join(", ")}`);
    };
    const defined = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

    const price_minor = number("price", parsePrice);
    const compare_at_minor = number("compare_at", parsePrice);
    const stock = number("stock", parseCount);
    rows.push({
      row, slug, sku, stock,
      product: defined({
        name: get("name") || undefined, brand: get("brand") || undefined,
        age_group: choice("age_group", AGE_GROUPS), status: choice("status", STATUSES),
      }),
      variant: defined({ name: get("variant_name") || undefined, price_minor, compare_at_minor }),
    });
  }
  return { rows, issues };
}
