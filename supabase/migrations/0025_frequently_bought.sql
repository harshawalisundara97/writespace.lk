-- Frequently bought together — CUST-03
-- Co-purchase counts: for a product, the other published products that appear in the same
-- paid/fulfilled/shipped/delivered orders, counted once per order. Pairs below `min_count`
-- (owner decision 2026-11-25: 3) are dropped. Aggregate only — no order or customer data
-- leaves the function, so it is safe to expose to anon (order_items itself stays RLS-locked).

create index if not exists idx_order_items_variant on order_items(variant_id);

create or replace function frequently_bought_together(pid uuid, min_count int default 3, lim int default 4)
returns table (product_id uuid, together_count int)
language sql stable security definer set search_path = public as $$
  with paid_orders as (
    select distinct oi.order_id
    from order_items oi
    join product_variants v on v.id = oi.variant_id
    join orders o on o.id = oi.order_id
    where v.product_id = pid
      and o.status in ('paid', 'fulfilled', 'shipped', 'delivered')
  )
  select v.product_id, count(distinct oi.order_id)::int as together_count
  from paid_orders po
  join order_items oi on oi.order_id = po.order_id
  join product_variants v on v.id = oi.variant_id
  join products p on p.id = v.product_id and p.status = 'published'
  where v.product_id <> pid
  group by v.product_id
  having count(distinct oi.order_id) >= greatest(coalesce(min_count, 3), 1)
  order by together_count desc, v.product_id
  limit least(greatest(coalesce(lim, 4), 1), 20);
$$;
revoke all on function frequently_bought_together(uuid, int, int) from public;
grant execute on function frequently_bought_together(uuid, int, int) to anon, authenticated, service_role;
