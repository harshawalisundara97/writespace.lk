import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { demoSearchMisses, demoSearchSynonyms } from "@/lib/demo/data";
import type { SearchSynonym } from "@/lib/search/expand";

export interface SearchMiss { term: string; count: number; last_seen: string }

/** Top zero-result searches and all synonyms, for /admin/search. */
export async function getSearchInsights(): Promise<{ misses: SearchMiss[]; synonyms: Required<SearchSynonym>[] }> {
  if (!hasSupabase()) return { misses: demoSearchMisses, synonyms: demoSearchSynonyms };
  const db = createAdminClient();
  const [misses, synonyms] = await Promise.all([
    db.from("search_misses").select("term,count,last_seen").order("count", { ascending: false }).order("last_seen", { ascending: false }).limit(100),
    db.from("search_synonyms").select("id,term,alternatives").order("term").limit(1000),
  ]);
  return { misses: (misses.data ?? []) as SearchMiss[], synonyms: (synonyms.data ?? []) as Required<SearchSynonym>[] };
}
