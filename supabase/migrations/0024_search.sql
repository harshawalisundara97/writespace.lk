-- Search quality — CUST-01
-- Typo-tolerant product search (pg_trgm word similarity), admin-editable synonyms
-- (incl. Singlish / Sinhala / Tamil words → English catalogue terms), and a log of
-- searches that found nothing so staff can add synonyms or products.

create extension if not exists "pg_trgm";

-- ---------- synonyms ----------
create table if not exists search_synonyms (
  id uuid primary key default gen_random_uuid(),
  term text not null unique check (char_length(term) between 1 and 60 and term = lower(btrim(term))),
  alternatives text[] not null check (cardinality(alternatives) between 1 and 10),
  created_at timestamptz not null default now()
);
alter table search_synonyms enable row level security;
drop policy if exists search_synonyms_read on search_synonyms;
create policy search_synonyms_read on search_synonyms for select using (true);
drop policy if exists search_synonyms_admin on search_synonyms;
create policy search_synonyms_admin on search_synonyms for all
  using (has_perm('products:write')) with check (has_perm('products:write'));

-- Starter list (drafted; owner to review the si/ta wording).
insert into search_synonyms (term, alternatives) values
  ('exercise book', array['notebook']),
  ('cr book', array['notebook']),
  ('copy book', array['notebook']),
  ('copy', array['notebook']),
  ('rubber', array['eraser']),
  ('biro', array['ballpoint pen', 'pen']),
  ('ball pen', array['ballpoint pen', 'pen']),
  ('colour pencils', array['coloured pencils', 'colour pencil']),
  ('color', array['colour']),
  ('gum', array['glue']),
  ('tippex', array['correction pen', 'correction tape']),
  ('file', array['folder']),
  ('sharpner', array['sharpener']),
  ('paint', array['watercolour', 'paint set']),
  ('අභ්‍යාස පොත', array['notebook']),
  ('පොත', array['notebook']),
  ('පෑන', array['pen']),
  ('පැන්සල', array['pencil']),
  ('මකනය', array['eraser']),
  ('පාට පැන්සල්', array['coloured pencils']),
  ('நோட்டுப் புத்தகம்', array['notebook']),
  ('பேனா', array['pen']),
  ('பென்சில்', array['pencil']),
  ('அழிப்பான்', array['eraser']),
  ('கிரேயான்', array['crayons'])
on conflict (term) do nothing;

-- ---------- zero-result log ----------
create table if not exists search_misses (
  term text primary key check (char_length(term) between 2 and 80),
  count int not null default 1,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists idx_search_misses_count on search_misses(count desc, last_seen desc);
alter table search_misses enable row level security;
drop policy if exists search_misses_admin on search_misses;
create policy search_misses_admin on search_misses for all
  using (has_perm('products:write')) with check (has_perm('products:write'));

-- Anyone may record a miss; capped so the table can't be flooded with junk terms.
create or replace function log_search_miss(t text) returns void
language plpgsql security definer set search_path = public as $$
declare
  norm text := lower(btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g')));
begin
  if char_length(norm) < 2 or char_length(norm) > 80 then return; end if;
  if not exists (select 1 from search_misses where term = norm)
     and (select count(*) from search_misses) >= 5000 then return; end if;
  insert into search_misses (term) values (norm)
  on conflict (term) do update set count = search_misses.count + 1, last_seen = now();
end;
$$;
revoke all on function log_search_miss(text) from public;
grant execute on function log_search_miss(text) to anon, authenticated, service_role;

-- ---------- typo-tolerant fallback ----------
-- Substring match or trigram word similarity ≥ 0.45 on name/brand, best first.
create or replace function search_products_fuzzy(q text, lim int default 10)
returns setof products language sql stable as $$
  select p.* from products p
  where p.status = 'published'
    and char_length(btrim(q)) >= 2
    and (
      strpos(lower(p.name), lower(btrim(q))) > 0
      or word_similarity(lower(btrim(q)), lower(p.name)) >= 0.45
      or word_similarity(lower(btrim(q)), lower(coalesce(p.brand, ''))) >= 0.45
    )
  order by greatest(
      word_similarity(lower(btrim(q)), lower(p.name)),
      word_similarity(lower(btrim(q)), lower(coalesce(p.brand, '')))
    ) desc, p.name
  limit least(greatest(coalesce(lim, 10), 1), 200);
$$;
grant execute on function search_products_fuzzy(text, int) to anon, authenticated, service_role;
