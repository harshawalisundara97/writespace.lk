-- WS-004 (audit T11, T27, N13).
-- Staff stock changes (product form, inventory page, CSV import): one locked, recorded step (WS-004).
-- items: [{"variant_id": "...", "change": -2}] for a plus/minus change, or
--        [{"variant_id": "...", "set_to": 40}] for an exact count.
-- All items are applied or none. Refuses to go below the units held for open orders.
-- Returns [{"variant_id", "before", "after"}] for the items whose stock changed.
create or replace function adjust_stock(items jsonb, who uuid, why text)
returns jsonb as $$
declare
  it jsonb;
  vid uuid;
  cur inventory%rowtype;
  target bigint;
  result jsonb := '[]'::jsonb;
begin
  if coalesce(trim(why), '') = '' then
    raise exception 'A stock change needs a reason' using errcode = 'P0001';
  end if;
  -- lock rows in a deterministic order to avoid deadlocks (same order as reserve_stock)
  for it in select * from jsonb_array_elements(items) order by (value->>'variant_id')
  loop
    vid := (it->>'variant_id')::uuid;
    insert into inventory (variant_id) values (vid) on conflict (variant_id) do nothing;
    select * into cur from inventory where variant_id = vid for update;

    target := coalesce((it->>'set_to')::bigint, cur.on_hand::bigint + (it->>'change')::bigint);
    if target is null then
      raise exception 'Stock change is missing a number' using errcode = 'P0001';
    end if;
    continue when target = cur.on_hand;
    if target < cur.on_hand and target < cur.reserved then
      raise exception 'Stock for % can''t go below the % held for open orders',
        (select sku from product_variants where id = vid), cur.reserved using errcode = 'P0001';
    end if;

    update inventory set on_hand = target where variant_id = vid;
    insert into inventory_ledger (variant_id, change, reason, note, actor)
      values (vid, target - cur.on_hand, 'manual_adjust', trim(why), who);
    result := result || jsonb_build_object('variant_id', vid, 'before', cur.on_hand, 'after', target);
  end loop;
  return result;
end;
$$ language plpgsql security definer set search_path = public;

revoke all on function adjust_stock(jsonb, uuid, text) from public, anon, authenticated;
grant execute on function adjust_stock(jsonb, uuid, text) to service_role;
