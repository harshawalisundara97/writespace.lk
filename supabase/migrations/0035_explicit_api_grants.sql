-- Least-privilege access for the public Data API.
--
-- Why: Supabase projects created since 2026-05-30 no longer give anon / authenticated / service_role
-- access to new tables, so without grants every query fails ("permission denied"), the server's included.
-- 0001–0034 relied on the old automatic grants, which were also far too broad.
--
-- The rule from here on: anyone can call the Data API directly with the public key, so it allows only
-- what the shop's own pages need as that person. ALL staff work goes through the server, which checks
-- the person's permission (src/lib/auth/guards.ts), uses the service-role key and writes the audit log.
-- Staff and admins therefore have no more direct access than a customer. That also closes direct writes
-- that skipped the audit log (e.g. changing an order's total).
--
-- This is the complete list of policies and grants. A later migration that adds a table must enable
-- RLS and grant access itself. Works the same whichever default the project was created with.

-- ---------- start from nothing ----------
do $$
declare r record;
begin
  for r in select tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
  -- Postgres lets everyone run new functions by default. Extension functions (pg_trgm) are left alone.
  for r in select p.oid::regprocedure as f from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
             and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e') loop
    execute format('revoke all on function %s from public, anon, authenticated', r.f);
    execute format('grant execute on function %s to service_role', r.f);
  end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated, service_role;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;

-- ---------- the server ----------
grant select, insert, update, delete on all tables in schema public to service_role;
-- The audit log can be added to and read, never rewritten.
revoke update, delete on audit_logs from service_role;

-- ---------- everyone: the published shop, read-only ----------
grant select on
  categories, collections, products, product_collections, product_variants, inventory, banners,
  store_settings, reviews, review_media, bundles, bundle_items, school_book_list_items, search_synonyms
to anon, authenticated;
-- notes is for staff only.
grant select (id, school, grade, academic_year, status) on school_book_lists to anon, authenticated;

create policy pub_read_categories  on categories  for select using (true);
create policy pub_read_collections on collections for select using (true);
create policy pub_read_settings    on store_settings for select using (true);
create policy search_synonyms_read on search_synonyms for select using (true);
create policy pub_read_banners on banners for select
  using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));
create policy pub_read_products on products for select using (status = 'published');
-- A draft product's prices, codes and stock stay private too (these subqueries see only what the rules above allow).
create policy pub_read_variants on product_variants for select
  using (is_active and exists (select 1 from products p where p.id = product_id and p.status = 'published'));
create policy pub_read_inventory on inventory for select
  using (exists (select 1 from product_variants v where v.id = variant_id));
create policy pub_read_pcoll on product_collections for select
  using (exists (select 1 from products p where p.id = product_id and p.status = 'published'));
create policy pub_read_bundles on bundles for select using (status = 'published');
create policy pub_read_bundle_items on bundle_items for select
  using (exists (select 1 from bundles b where b.id = bundle_id and b.status = 'published'));
create policy pub_read_school_book_lists on school_book_lists for select using (status = 'published');
create policy pub_read_school_book_list_items on school_book_list_items for select
  using (exists (select 1 from school_book_lists l where l.id = list_id and l.status = 'published'));
create policy pub_read_reviews on reviews for select using (is_approved);
create policy read_review_media on review_media for select
  using (exists (select 1 from reviews r where r.id = review_id and (r.is_approved or r.customer_id = auth.uid())));

-- ---------- signed-in people: their own things ----------
grant select on customers, order_items, wishlists, review_votes to authenticated;
-- email, is_blocked and dates are not theirs to change.
grant update (full_name, phone, marketing_email_opt_in, cart_reminders_opt_out, back_in_stock_opt_out, order_updates_channel)
  on customers to authenticated;
-- Everything except staff notes and internal fields.
grant select (id, order_number, customer_id, email, status, currency, subtotal_minor, discount_minor, shipping_minor,
  tax_minor, total_minor, shipping_address, delivery_method, payment_method, tracking_number, courier, tracking_url, placed_at, created_at)
  on orders to authenticated;
grant select (id, customer_id, order_id, kind, points, note, created_at, expires_at) on loyalty_ledger to authenticated;
grant select, insert, update, delete on addresses to authenticated;
grant insert, update, delete on wishlists to authenticated;
grant insert (id, product_id, customer_id, rating, title, body, is_approved) on reviews to authenticated;
grant insert, delete on review_votes to authenticated;
-- The site's front door asks "does this person have a staff row?" before the server checks permissions.
grant select (id) on admin_users to authenticated;

create policy cust_self_read on customers for select using (id = auth.uid());
create policy cust_self_update on customers for update using (id = auth.uid()) with check (id = auth.uid());
create policy order_read_own on orders for select using (customer_id = auth.uid());
create policy order_items_read_own on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and o.customer_id = auth.uid()));
create policy loyalty_self_read on loyalty_ledger for select using (customer_id = auth.uid());
create policy address_owner_all on addresses for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy wishlist_owner_all on wishlists for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy staff_read_self on admin_users for select using (id = auth.uid());
-- Blocked customers can't post by calling the API directly either. (New reviews always start unapproved: 0032.)
create policy rev_read_own on reviews for select using (customer_id = auth.uid());
create policy rev_insert_own on reviews for insert with check (
  customer_id = auth.uid() and exists (select 1 from customers c where c.id = auth.uid() and not c.is_blocked));
create policy vote_read_own on review_votes for select using (customer_id = auth.uid());
create policy vote_insert_own on review_votes for insert with check (
  customer_id = auth.uid()
  and exists (select 1 from customers c where c.id = auth.uid() and not c.is_blocked)
  and exists (select 1 from reviews r where r.id = review_id and r.is_approved and r.customer_id <> auth.uid()));
create policy vote_delete_own on review_votes for delete using (customer_id = auth.uid());

-- ---------- functions people may call ----------
grant execute on function search_products_fuzzy(text, int), log_search_miss(text) to anon, authenticated;
grant execute on function claim_guest_orders() to authenticated;
-- Used by the 0031 trigger that protects customer rows; only ever answers about the caller.
grant execute on function is_admin() to authenticated;

-- No access at all, except through the server: admin_users (beyond the above), audit_logs, carts, cart_items,
-- inventory_ledger, payments, promotions, promotion_redemptions, quotes, quote_items, refunds, search_misses,
-- stock_alerts, webhook_events.
