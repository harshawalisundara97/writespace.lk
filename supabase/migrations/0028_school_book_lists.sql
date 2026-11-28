-- Saved school book lists — TASK-NEXT-004c
-- Staff save a school's stationery list per school + grade + academic year: each line keeps
-- the school's own wording (label) and, when matched, the product/variant to sell for it.
-- Unmatched lines stay label-only so parents still see them. Published lists are public
-- (the school/grade picker, 004d, reads them); drafts are admin-only.

create table if not exists school_book_lists (
  id uuid primary key default gen_random_uuid(),
  school text not null check (char_length(btrim(school)) between 2 and 120),
  grade text not null check (char_length(btrim(grade)) between 1 and 40),
  academic_year int not null check (academic_year between 2020 and 2100),
  notes text check (notes is null or char_length(notes) <= 1000),
  status product_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists uq_school_book_lists_key
  on school_book_lists (lower(btrim(school)), lower(btrim(grade)), academic_year);
create index if not exists idx_school_book_lists_status on school_book_lists(status);
drop trigger if exists t_school_book_lists_updated on school_book_lists;
create trigger t_school_book_lists_updated before update on school_book_lists
  for each row execute function set_updated_at();

create table if not exists school_book_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references school_book_lists(id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 200),
  product_id uuid references products(id) on delete set null,          -- null = not matched
  variant_id uuid references product_variants(id) on delete set null,  -- null = product's first variant
  quantity int not null default 1 check (quantity between 1 and 99),
  position int not null default 0
);
create index if not exists idx_school_book_list_items_list on school_book_list_items(list_id, position);

alter table school_book_lists      enable row level security;
alter table school_book_list_items enable row level security;

drop policy if exists pub_read_school_book_lists on school_book_lists;
create policy pub_read_school_book_lists on school_book_lists for select
  using (status = 'published' or is_admin());
drop policy if exists pub_read_school_book_list_items on school_book_list_items;
create policy pub_read_school_book_list_items on school_book_list_items for select
  using (exists (select 1 from school_book_lists l where l.id = list_id and (l.status = 'published' or is_admin())));

drop policy if exists admin_write_school_book_lists on school_book_lists;
create policy admin_write_school_book_lists on school_book_lists for all
  using (has_perm('products:write')) with check (has_perm('products:write'));
drop policy if exists admin_write_school_book_list_items on school_book_list_items;
create policy admin_write_school_book_list_items on school_book_list_items for all
  using (has_perm('products:write')) with check (has_perm('products:write'));
