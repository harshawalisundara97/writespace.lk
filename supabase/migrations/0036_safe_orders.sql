-- Cash orders that can't be duplicated, oversold or left half-finished, plus request limits.
-- Each function runs as one transaction: everything happens, or nothing does.

-- ---------- request limits ----------
-- Kept in the database because the site runs on many short-lived servers that share no memory.
-- key is a one-way hash made by the server; no address or email is stored.
create table rate_limits (
  key text not null check (char_length(key) <= 100),
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);
create index idx_rate_limits_window on rate_limits (window_start);
alter table rate_limits enable row level security;
revoke all on rate_limits from anon, authenticated, service_role; -- only through the function below

-- Counts one request. True while within p_max per p_window seconds.
create function take_rate_limit(p_key text, p_max int, p_window int) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_max < 1 or p_window < 1 then raise exception 'BAD_LIMIT'; end if;
  insert into rate_limits as r (key, window_start)
  values (p_key, to_timestamp(floor(extract(epoch from now()) / p_window) * p_window))
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into n;
  if random() < 0.01 then
    delete from rate_limits where ctid in (
      select ctid from rate_limits where window_start < now() - interval '2 days' limit 500 for update skip locked);
  end if;
  return n <= p_max;
end $$;

-- ---------- place a cash-on-delivery order ----------
create index idx_orders_cod_phone on orders ((shipping_address->>'phone'), created_at) where payment_method = 'cod';
create index idx_orders_cod_email on orders (lower(email), created_at) where payment_method = 'cod';

-- p_key   one use per checkout page (made by the server, tied to the cart)
-- p_order amounts and contact details, already worked out by the server
-- p_lines [{"variant_id","quantity","unit_price_minor","product_name","sku"}]
-- Returns {"id","order_number","duplicate"}. Refusals raise a short code the server turns into a message.
create function place_cod_order(p_key text, p_cart uuid, p_order jsonb, p_lines jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  o orders%rowtype;
  l record;
  phone text := p_order->'shipping_address'->>'phone';
  mail text := lower(p_order->>'email');
  who uuid := (p_order->>'customer_id')::uuid;
  points int := coalesce((p_order->>'loyalty_points_redeemed')::int, 0);
  tries int := 0;
  taken text;
begin
  if coalesce(p_key, '') = '' or p_cart is null or coalesce(jsonb_array_length(p_lines), 0) = 0
     or coalesce(phone, '') = '' or coalesce(mail, '') = '' then
    raise exception 'BAD_ORDER' using errcode = 'P0001';
  end if;

  -- One order at a time per cart: a second click waits here, then finds the first one's order.
  perform 1 from carts where id = p_cart for update;
  if not found then raise exception 'CART_CHANGED' using errcode = 'P0001'; end if;
  select * into o from orders where idempotency_key = p_key;
  if found then
    if o.cart_id is distinct from p_cart then raise exception 'BAD_ORDER' using errcode = 'P0001'; end if;
    return jsonb_build_object('id', o.id, 'order_number', o.order_number, 'duplicate', true);
  end if;

  -- The cart must still hold exactly what is being ordered (another tab may have ordered or changed it).
  perform 1 from cart_items where cart_id = p_cart order by id for update;
  if exists (
    select 1 from (select variant_id, quantity from cart_items where cart_id = p_cart) c
    full join (select (x->>'variant_id')::uuid as variant_id, sum((x->>'quantity')::int)::int as quantity
               from jsonb_array_elements(p_lines) x group by 1) w using (variant_id)
    where c.quantity is distinct from w.quantity
  ) then raise exception 'CART_CHANGED' using errcode = 'P0001'; end if;

  -- The amounts must add up.
  if (select sum((x->>'quantity')::bigint * (x->>'unit_price_minor')::bigint) from jsonb_array_elements(p_lines) x)
       <> (p_order->>'subtotal_minor')::bigint
     or (p_order->>'total_minor')::bigint < 0
     or exists (select 1 from jsonb_array_elements(p_lines) x where (x->>'unit_price_minor')::bigint < 0) then
    raise exception 'BAD_ORDER' using errcode = 'P0001';
  end if;

  -- At most 5 cash orders a day for one phone number, and for one email. Counted one at a time.
  perform pg_advisory_xact_lock(hashtext('cod-phone'), hashtext(phone));
  perform pg_advisory_xact_lock(hashtext('cod-email'), hashtext(mail));
  if (select count(*) from orders where payment_method = 'cod' and shipping_address->>'phone' = phone and created_at > now() - interval '1 day') >= 5
     or (select count(*) from orders where payment_method = 'cod' and lower(email) = mail and created_at > now() - interval '1 day') >= 5 then
    raise exception 'TOO_MANY_ORDERS' using errcode = 'P0001';
  end if;

  -- Take the stock. Same lock order as every other stock function, so no deadlocks.
  for l in select (x->>'variant_id')::uuid as variant_id, (x->>'quantity')::int as quantity
           from jsonb_array_elements(p_lines) x order by x->>'variant_id'
  loop
    if l.quantity is null or l.quantity < 1 then raise exception 'BAD_ORDER' using errcode = 'P0001'; end if;
    if not exists (select 1 from product_variants v join products p on p.id = v.product_id
                   where v.id = l.variant_id and v.is_active and p.status = 'published') then
      raise exception 'NOT_FOR_SALE' using errcode = 'P0001';
    end if;
    update inventory set on_hand = on_hand - l.quantity
      where variant_id = l.variant_id and on_hand - reserved >= l.quantity;
    if not found then raise exception 'OUT_OF_STOCK' using errcode = 'P0001'; end if;
  end loop;

  -- The order, trying another number if that one is taken.
  loop
    tries := tries + 1;
    begin
      insert into orders (
        order_number, customer_id, email, status, currency, subtotal_minor, discount_minor, shipping_minor, tax_minor, total_minor,
        payment_method, cod_fee_minor, gift_wrap, gift_wrap_minor, gift_message, loyalty_points_redeemed, loyalty_discount_minor,
        placed_at, shipping_address, delivery_method, idempotency_key, cart_id)
      values (
        'WS-' || to_char(now() at time zone 'Asia/Colombo', 'YYYYMMDD') || '-' || (100000 + floor(random() * 900000))::int,
        who, p_order->>'email', 'pending_payment', coalesce(p_order->>'currency', 'LKR'),
        (p_order->>'subtotal_minor')::int, coalesce((p_order->>'discount_minor')::int, 0), coalesce((p_order->>'shipping_minor')::int, 0),
        coalesce((p_order->>'tax_minor')::int, 0), (p_order->>'total_minor')::int,
        'cod', coalesce((p_order->>'cod_fee_minor')::int, 0), coalesce((p_order->>'gift_wrap')::boolean, false),
        coalesce((p_order->>'gift_wrap_minor')::int, 0), p_order->>'gift_message', points, coalesce((p_order->>'loyalty_discount_minor')::int, 0),
        now(), p_order->'shipping_address', p_order->>'delivery_method', p_key, p_cart)
      returning * into o;
      exit;
    exception when unique_violation then
      get stacked diagnostics taken = constraint_name;
      if taken <> 'orders_order_number_key' or tries >= 5 then raise; end if;
    end;
  end loop;

  insert into order_items (order_id, variant_id, product_name, sku, unit_price_minor, quantity, line_total_minor)
  select o.id, (x->>'variant_id')::uuid, x->>'product_name', x->>'sku', (x->>'unit_price_minor')::int, (x->>'quantity')::int,
         (x->>'unit_price_minor')::int * (x->>'quantity')::int
  from jsonb_array_elements(p_lines) x;
  insert into inventory_ledger (variant_id, change, reason, note)
  select (x->>'variant_id')::uuid, -(x->>'quantity')::int, 'order_decrement', o.order_number from jsonb_array_elements(p_lines) x;
  insert into payments (order_id, provider, status, amount_minor, currency)
  values (o.id, 'cod', 'requires_payment', o.total_minor, o.currency);

  if points > 0 then
    -- The server worked out the spendable balance (expiry included). This stops two orders spending the same points.
    perform 1 from customers where id = who for update;
    if not found or coalesce((select sum(g.points) from loyalty_ledger g where g.customer_id = who), 0) < points then
      raise exception 'NOT_ENOUGH_POINTS' using errcode = 'P0001';
    end if;
    insert into loyalty_ledger (customer_id, order_id, kind, points, actor_id) values (who, o.id, 'redeem', -points, who);
    insert into audit_logs (actor, action, entity, entity_id, after)
    values (who, 'loyalty.redeem', 'orders', o.id, jsonb_build_object('points', -points, 'discount_minor', o.loyalty_discount_minor));
  end if;

  delete from cart_items where cart_id = p_cart;
  insert into audit_logs (action, entity, entity_id, after)
  values ('order.placed_cod', 'orders', o.id, jsonb_build_object('status', o.status, 'payment_method', 'cod', 'total_minor', o.total_minor));
  return jsonb_build_object('id', o.id, 'order_number', o.order_number, 'duplicate', false);
end $$;

-- ---------- cancel an order whose stock was already taken (cash on delivery, invoice) ----------
-- Status, stock and payment change together, and only once. False if the status is no longer p_from.
create function cancel_stocked_order(p_order uuid, p_from order_status, p_actor uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare items jsonb;
begin
  update orders set status = 'cancelled' where id = p_order and status = p_from and p_from <> 'cancelled' and payment_method in ('cod', 'invoice');
  if not found then return false; end if;
  select jsonb_agg(jsonb_build_object('variant_id', variant_id, 'quantity', quantity) order by variant_id) into items
  from order_items where order_id = p_order and variant_id is not null;
  if items is not null then perform restock(items, p_actor); end if;
  update payments set status = 'failed' where order_id = p_order;
  insert into audit_logs (actor, action, entity, entity_id, before, after)
  values (p_actor, 'order.transition', 'orders', p_order, jsonb_build_object('status', p_from), jsonb_build_object('status', 'cancelled'));
  return true;
end $$;

revoke all on function take_rate_limit(text, int, int), place_cod_order(text, uuid, jsonb, jsonb),
  cancel_stocked_order(uuid, order_status, uuid) from public, anon, authenticated;
grant execute on function take_rate_limit(text, int, int), place_cod_order(text, uuid, jsonb, jsonb),
  cancel_stocked_order(uuid, order_status, uuid) to service_role;
