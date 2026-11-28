-- Review photos + helpful votes — CUST-07
-- Decided 2026-11-27: up to 3 photos per review (JPEG/PNG/WebP, 5 MB each), moderated together
-- with the review (no separate approval). Photos live in the PRIVATE `review-media` bucket and are
-- only served as short-lived signed URLs for approved reviews (or to the author / staff), so a
-- pending or hidden review's photos are never public. Uploads go straight to Storage through
-- signed upload URLs issued by the server after it has created the review; the server then
-- verifies each object (magic bytes, size) before recording it in `review_media`.
-- Helpful votes: one per customer per review; not on your own review; approved reviews only.

alter table reviews add column if not exists helpful_count int not null default 0 check (helpful_count >= 0);
create index if not exists idx_reviews_product_helpful on reviews(product_id, helpful_count desc, created_at desc);

create table if not exists review_media (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references reviews(id) on delete cascade,
  path text not null unique check (char_length(path) between 3 and 300),
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes int not null check (size_bytes between 1 and 5242880),
  position smallint not null check (position between 0 and 2),   -- 0..2 + unique = max 3 per review
  created_at timestamptz not null default now(),
  unique (review_id, position)
);

create table if not exists review_votes (
  review_id uuid not null references reviews(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, customer_id)
);
create index if not exists idx_review_votes_customer on review_votes(customer_id);

alter table review_media enable row level security;
alter table review_votes enable row level security;

-- Media rows follow their review's visibility. Writes: server (service role) or staff only.
drop policy if exists read_review_media on review_media;
create policy read_review_media on review_media for select using (
  exists (select 1 from reviews r where r.id = review_id
          and (r.is_approved or r.customer_id = auth.uid() or is_admin()))
);
drop policy if exists admin_write_review_media on review_media;
create policy admin_write_review_media on review_media for all
  using (has_perm('products:write')) with check (has_perm('products:write'));

-- Votes: a customer sees, adds and removes only their own; only on approved reviews by others.
drop policy if exists vote_read_own on review_votes;
create policy vote_read_own on review_votes for select using (customer_id = auth.uid() or is_admin());
drop policy if exists vote_insert_own on review_votes;
create policy vote_insert_own on review_votes for insert with check (
  customer_id = auth.uid()
  and exists (select 1 from reviews r where r.id = review_id and r.is_approved and r.customer_id <> auth.uid())
);
drop policy if exists vote_delete_own on review_votes;
create policy vote_delete_own on review_votes for delete using (customer_id = auth.uid());

-- Keep reviews.helpful_count in step with review_votes.
create or replace function review_votes_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update reviews set helpful_count = helpful_count + 1 where id = new.review_id;
  elsif tg_op = 'DELETE' then
    update reviews set helpful_count = greatest(helpful_count - 1, 0) where id = old.review_id;
  end if;
  return null;
end $$;
drop trigger if exists t_review_votes_count on review_votes;
create trigger t_review_votes_count after insert or delete on review_votes
  for each row execute function review_votes_count();

-- `rev_update_own` lets a customer update their own review row; stop that from self-approving
-- (which would publish unmoderated photos) or editing the vote count. Nested updates from the
-- vote trigger (pg_trigger_depth() > 1) and the service role (no auth.uid()) pass through.
create or replace function reviews_guard_customer_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if pg_trigger_depth() = 1 and auth.uid() is not null and not is_admin() then
    new.is_approved   := old.is_approved;
    new.helpful_count := old.helpful_count;
    new.product_id    := old.product_id;
    new.customer_id   := old.customer_id;
  end if;
  return new;
end $$;
drop trigger if exists t_reviews_guard_customer_update on reviews;
create trigger t_reviews_guard_customer_update before update on reviews
  for each row execute function reviews_guard_customer_update();

-- Private bucket; limits enforced by Storage too. No storage.objects policies: only the
-- service role (server) reads/writes, and signed URLs grant time-limited access.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-media', 'review-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
