// Pure, client-safe search helpers — CUST-01.
// Synonym expansion and a pg_trgm-style word similarity used by demo mode and tests.

export interface SearchSynonym { id?: string; term: string; alternatives: string[] }

/** Lower-case, collapse whitespace, drop characters that are websearch operators or punctuation. */
export function normalizeTerm(raw: string): string {
  return raw
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}‍]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

/**
 * The search term plus one variant per matching synonym alternative.
 * A synonym matches when its term appears as whole words in the search
 * (e.g. "a5 exercise book" → "a5 notebook"). Longest synonyms apply first;
 * a synonym inside a longer one that matched is skipped. Order is stable, no duplicates.
 */
export function expandQuery(raw: string, synonyms: SearchSynonym[]): string[] {
  const term = normalizeTerm(raw);
  if (!term) return [];
  const out = [term];
  const used: string[] = [];
  const sorted = [...synonyms].sort((a, b) => b.term.length - a.term.length);
  for (const s of sorted) {
    const key = normalizeTerm(s.term);
    if (!key || used.some((u) => u.includes(key))) continue;
    const re = new RegExp(`(^|\\s)${escapeRe(key)}(?=\\s|$)`, "u");
    if (!re.test(term)) continue;
    used.push(key);
    for (const alt of s.alternatives) {
      const a = normalizeTerm(alt);
      if (!a) continue;
      const variant = term.replace(re, (_m, pre: string) => `${pre}${a}`);
      if (!out.includes(variant)) out.push(variant);
    }
  }
  return out.slice(0, 12);
}

/** Postgres `websearch_to_tsquery` input: words AND-ed within a variant, variants OR-ed. */
export function toWebsearch(variants: string[]): string {
  return variants.map(normalizeTerm).filter(Boolean).join(" or ");
}

function trigrams(word: string): Set<string> {
  const padded = `  ${word} `;
  const set = new Set<string>();
  const chars = Array.from(padded);
  for (let i = 0; i + 3 <= chars.length; i++) set.add(chars.slice(i, i + 3).join(""));
  return set;
}

function wordTrigrams(s: string): Set<string> {
  const set = new Set<string>();
  for (const w of normalizeTerm(s).split(" ").filter(Boolean)) for (const t of trigrams(w)) set.add(t);
  return set;
}

/**
 * Approximation of pg_trgm `word_similarity(q, text)`: the best share of q's
 * trigrams found in any single word (or consecutive words) of `text`.
 */
export function wordSimilarity(q: string, text: string): number {
  const qt = wordTrigrams(q);
  if (!qt.size) return 0;
  const words = normalizeTerm(text).split(" ").filter(Boolean);
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i; j < words.length && j < i + 4; j++) {
      const span = wordTrigrams(words.slice(i, j + 1).join(" "));
      let common = 0;
      for (const t of qt) if (span.has(t)) common++;
      best = Math.max(best, common / qt.size);
    }
  }
  return best;
}

export const FUZZY_THRESHOLD = 0.45;

interface Searchable { name: string; brand: string | null; description?: string | null }

/**
 * Score a product for the search variants (0 = no match). Exact phrase in the
 * name beats all words present, which beats a typo-tolerant match.
 */
export function scoreProduct(p: Searchable, variants: string[]): number {
  const name = normalizeTerm(p.name);
  const hay = normalizeTerm([p.name, p.brand ?? "", p.description ?? ""].join(" "));
  let best = 0;
  for (const v of variants) {
    if (!v) continue;
    if (name.includes(v)) { best = Math.max(best, 3); continue; }
    const words = v.split(" ");
    if (words.every((w) => hay.includes(w))) { best = Math.max(best, 2); continue; }
    const sim = Math.max(wordSimilarity(v, p.name), wordSimilarity(v, p.brand ?? ""));
    if (sim >= FUZZY_THRESHOLD) best = Math.max(best, sim);
  }
  return best;
}

/** Products matching any variant, best first (stable on ties). */
export function rankProducts<T extends Searchable>(products: T[], variants: string[], limit = 50): T[] {
  return products
    .map((p, i) => ({ p, i, s: scoreProduct(p, variants) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.p);
}
