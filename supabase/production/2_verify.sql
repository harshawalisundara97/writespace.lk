-- Production step 3: read-only. Run AFTER the migrations. Every row must say ok = true.
-- The last row ("no sample data") is only meant to pass before you add your own products.
with
pub as (select c.oid, c.relname, c.relrowsecurity from pg_class c
        where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'),
cmds as (select unnest(array['SELECT','INSERT','UPDATE','DELETE']) as cmd),
-- Tables a signed-out visitor is meant to read.
visitor(t) as (values ('categories'),('collections'),('products'),('product_collections'),('product_variants'),
  ('inventory'),('banners'),('store_settings'),('reviews'),('review_media'),('bundles'),('bundle_items'),
  ('school_book_lists'),('school_book_list_items'),('search_synonyms')),
-- Everything a signed-in person may do directly, beyond what a visitor can. Staff and admins get no more:
-- their work goes through the server, which checks permissions.
member(t, cmd) as (values ('customers','SELECT'),('customers','UPDATE'),('orders','SELECT'),('order_items','SELECT'),
  ('loyalty_ledger','SELECT'),('admin_users','SELECT'),('wishlists','SELECT'),('wishlists','INSERT'),('wishlists','UPDATE'),('wishlists','DELETE'),
  ('addresses','SELECT'),('addresses','INSERT'),('addresses','UPDATE'),('addresses','DELETE'),
  ('reviews','INSERT'),('review_votes','SELECT'),('review_votes','INSERT'),('review_votes','DELETE')),
-- Columns nobody may read or change directly.
hidden(t, col, cmd) as (values ('orders','notes','SELECT'),('school_book_lists','notes','SELECT'),('admin_users','role','SELECT'),
  ('admin_users','permissions','SELECT'),('customers','email','UPDATE'),('customers','is_blocked','UPDATE')),
granted as (select r.role, relname, cmd, case when cmd = 'DELETE' then has_table_privilege(r.role, oid, cmd) else has_any_column_privilege(r.role, oid, cmd) end as yes
  from pub, cmds, (values ('anon'),('authenticated')) r(role)),
server_only(f) as (values ('reserve_stock(jsonb,integer)'),('release_stock(jsonb)'),('commit_stock(jsonb)'),
  ('restock(jsonb,uuid)'),('sweep_expired_reservations()'),('adjust_stock(jsonb,uuid,text)'),
  ('place_cod_order(text,uuid,jsonb,jsonb)'),('cancel_stocked_order(uuid,order_status,uuid)'),('take_rate_limit(text,integer,integer)'),
  ('attach_guest_orders(uuid)'),('review_is_verified_purchase(uuid,uuid)')),
trig(tbl, name) as (values ('auth.users','on_auth_user_created'),('auth.users','on_auth_user_verified'),
  ('public.customers','t_customers_guard_self_update'),('public.reviews','t_reviews_guard_customer_update'),
  ('public.reviews','t_reviews_set_server_fields'),('public.orders','trg_loyalty_restore'),
  ('public.products','t_products_search'),('public.cart_items','t_cart_items_touch'),
  ('public.review_votes','t_review_votes_count'))
select * from (
  select 1 as n, '37 tables exist' as check, count(*) = 37 as ok, count(*)::text as found from pub
  union all
  select 2, 'row level security is on for every table', count(*) = 0, coalesce(string_agg(relname, ', '), 'none missing')
    from pub where not relrowsecurity
  union all
  select 3, 'server key can read and write every table (audit log: add only)', count(*) = 0, coalesce(string_agg(relname || ' ' || cmd, ', '), 'no differences')
    from pub, cmds where has_table_privilege('service_role', oid, cmd)
      <> (relname <> 'rate_limits' and not (relname = 'audit_logs' and cmd in ('UPDATE', 'DELETE')))
  union all
  select 4, 'signed-in people can do only what the shop needs', count(*) = 0, coalesce(string_agg(relname || ' ' || cmd, ', '), 'no differences')
    from granted where role = 'authenticated' and yes <> ((cmd = 'SELECT' and relname in (select t from visitor)) or (relname, cmd) in (select t, cmd from member))
  union all
  select 5, 'visitors can only read the public tables', count(*) = 0, coalesce(string_agg(relname || ' ' || cmd, ', '), 'no differences')
    from granted where role = 'anon' and yes <> (cmd = 'SELECT' and relname in (select t from visitor))
  union all
  select 6, 'stock and order functions are server-only', count(*) = 0, coalesce(string_agg(f, ', '), 'none exposed')
    from server_only where to_regprocedure('public.' || f) is null
      or has_function_privilege('anon', to_regprocedure('public.' || f), 'execute')
      or has_function_privilege('authenticated', to_regprocedure('public.' || f), 'execute')
      or not has_function_privilege('service_role', to_regprocedure('public.' || f), 'execute')
      and f not in ('attach_guest_orders(uuid)', 'review_is_verified_purchase(uuid,uuid)')
  union all
  select 7, 'elevated functions have a fixed search_path', count(*) = 0, coalesce(string_agg(proname, ', '), 'none missing')
    from pg_proc where pronamespace = 'public'::regnamespace and prosecdef
      and not coalesce(array_to_string(proconfig, ',') like '%search_path=%', false)
  union all
  select 8, 'security and stock triggers are enabled', count(*) = 0, coalesce(string_agg(tbl || '.' || name, ', '), 'none missing')
    from trig where not exists (select 1 from pg_trigger g where g.tgrelid = to_regclass(tbl) and g.tgname = name and g.tgenabled = 'O')
  union all
  select 9, 'all constraints and indexes are valid',
    not exists (select 1 from pg_constraint where connamespace = 'public'::regnamespace and not convalidated)
    and not exists (select 1 from pg_index i join pub on pub.oid = i.indrelid where not i.indisvalid),
    (select count(*) from pg_constraint where connamespace = 'public'::regnamespace and contype in ('c', 'f', 'p', 'u')) || ' constraints, '
    || (select count(*) from pg_index i join pub on pub.oid = i.indrelid) || ' indexes'
  union all
  select 10, 'product photos public, review photos private',
    coalesce(bool_or(id = 'product-images' and public) and bool_or(id = 'review-media' and not public), false),
    coalesce(string_agg(id || '=' || case when public then 'public' else 'private' end, ', '), 'no buckets') from storage.buckets
  union all
  select 11, 'cash on delivery is off until you turn it on in admin', not bool_or(cod_enabled), count(*) || ' settings row' from public.store_settings
  union all
  select 12, 'no sample data (only before first use)',
    (select count(*) from public.products) + (select count(*) from public.orders) + (select count(*) from public.promotions)
    + (select count(*) from public.banners) + (select count(*) from public.bundles) + (select count(*) from public.categories)
    + (select count(*) from public.reviews) + (select count(*) from public.school_book_lists) = 0,
    (select count(*) from public.products) || ' products, ' || (select count(*) from public.orders) || ' orders'
  union all
  select 13, 'staff notes, roles and account locks are hidden', count(*) = 0, coalesce(string_agg(t || '.' || col || ' ' || cmd, ', '), 'none exposed')
    from hidden where has_column_privilege('authenticated', 'public.' || t, col, cmd) or has_column_privilege('anon', 'public.' || t, col, cmd)
  union all
  select 14, 'no access rule mentions staff (they use the server)', count(*) = 0, coalesce(string_agg(tablename || '.' || policyname, ', '), 'none')
    from pg_policies where schemaname = 'public' and (coalesce(qual, '') || coalesce(with_check, '')) ~ 'is_admin|has_perm'
) r order by n;
