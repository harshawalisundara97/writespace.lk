import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import { demoSearchSynonyms } from "@/lib/demo/data";
import type { SearchSynonym } from "@/lib/search/expand";

/** All synonyms (small table; read once per request). */
export const getSearchSynonyms = cache(async (): Promise<SearchSynonym[]> => {
  if (!hasSupabase()) return demoSearchSynonyms;
  const supabase = await createClient();
  const { data } = await supabase.from("search_synonyms").select("id,term,alternatives").limit(1000);
  return (data ?? []) as SearchSynonym[];
});

/** Record a committed search that found nothing. Never throws. */
export async function logSearchMiss(term: string): Promise<void> {
  if (!hasSupabase()) return;
  try {
    const supabase = await createClient();
    await supabase.rpc("log_search_miss", { t: term });
  } catch { /* logging must not break search */ }
}
