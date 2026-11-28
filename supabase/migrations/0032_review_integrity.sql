-- AUD-03 (audit SEC-04, BUG-12, IMP-06). Reviews:
-- 1. A customer edit of rating/title/body on their own review sends it back to moderation
--    (before: an approved review could be rewritten and stay published).
-- 2. `verified` is computed server-side on insert: true only when the author has a paid,
--    fulfilled, shipped or delivered order containing the product (same statuses as 0025).
-- 3. `author_name` is stored on insert ("Nimali Perera" → "Nimali P."), because `customers`
--    RLS hides other customers' names from the storefront.
-- Both new columns are pinned on customer updates. Service role / staff pass through.
-- 4. Authors can read their own reviews (needed so an edit can un-approve; see below).
-- 5. A customer insert can't self-approve (found while testing AUD-03).

alter table reviews add column if not exists verified boolean not null default false;
alter table reviews add column if not exists author_name text;

-- Public display form of a customer's name: first name + last initial; null when unknown.
create or replace function review_display_name(full_name text) returns text
language sql immutable set search_path = public as $$
  select case
    when p is null or p[1] is null then null
    when array_length(p, 1) = 1 then p[1]
    else p[1] || ' ' || upper(left(p[array_length(p, 1)], 1)) || '.'
  end
  from (select regexp_split_to_array(nullif(btrim(full_name), ''), '\s+') as p) s
$$;

-- Whether a customer bought a product (any variant) in an order that was paid.
create or replace function review_is_verified_purchase(p_customer uuid, p_product uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from orders o
    join order_items oi on oi.order_id = o.id
    join product_variants v on v.id = oi.variant_id
    where o.customer_id = p_customer
      and v.product_id = p_product
      and o.status in ('paid', 'fulfilled', 'shipped', 'delivered')
  )
$$;
revoke all on function review_is_verified_purchase(uuid, uuid) from public, anon, authenticated;

-- Insert: the client can't choose these values. A customer-JWT insert also always starts
-- unmoderated with no votes (rev_insert_own only checks customer_id, so `is_approved = true`
-- used to self-publish through the REST API).
create or replace function reviews_set_server_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    new.is_approved   := false;
    new.helpful_count := 0;
  end if;
  new.verified    := review_is_verified_purchase(new.customer_id, new.product_id);
  new.author_name := (select review_display_name(c.full_name) from customers c where c.id = new.customer_id);
  return new;
end $$;
drop trigger if exists t_reviews_set_server_fields on reviews;
create trigger t_reviews_set_server_fields before insert on reviews
  for each row execute function reviews_set_server_fields();

-- Update guard (0029) + re-moderation on content edits + pin the new server fields.
create or replace function reviews_guard_customer_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if pg_trigger_depth() = 1 and auth.uid() is not null and not is_admin() then
    new.is_approved   := old.is_approved;
    new.helpful_count := old.helpful_count;
    new.product_id    := old.product_id;
    new.customer_id   := old.customer_id;
    new.verified      := old.verified;
    new.author_name   := old.author_name;
    if new.rating is distinct from old.rating
       or new.title is distinct from old.title
       or new.body  is distinct from old.body then
      new.is_approved := false;
    end if;
  end if;
  return new;
end $$;

-- Authors can read their own reviews (pending ones too). Without this, an edit that un-approves
-- a review fails RLS (the new row must stay visible to the updater) instead of re-moderating.
drop policy if exists rev_read_own on reviews;
create policy rev_read_own on reviews for select using (customer_id = auth.uid());

-- Backfill existing reviews.
update reviews r set
  verified    = review_is_verified_purchase(r.customer_id, r.product_id),
  author_name = coalesce(r.author_name, (select review_display_name(c.full_name) from customers c where c.id = r.customer_id));
