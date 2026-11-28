-- Guest -> account — CUST-04
-- Guest orders (customer_id null) are attached to an account only once that account's email
-- is VERIFIED (auth.users.email_confirmed_at set), and only orders placed with that same
-- email (case-insensitive). Runs server-side via a trigger on auth.users, so it works whether
-- the user signs up from the confirmation page or /register, and whether or not the redirect
-- after the verification link is handled. `claim_guest_orders()` lets a signed-in, verified
-- customer pick up guest orders placed later while signed out (called after sign-in).
-- Production MUST keep "Confirm email" on: with confirmations off, Supabase marks every
-- sign-up as verified, so whoever registers an address would receive its guest orders.

create index if not exists idx_orders_guest_email on orders (lower(email)) where customer_id is null;

-- Attach a verified user's guest orders; also seed a default saved address from the most
-- recent attached delivery order when the customer has none. Returns the number attached.
create or replace function attach_guest_orders(uid uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  u record;
  n int;
  addr jsonb;
begin
  select id, email, email_confirmed_at, raw_user_meta_data into u from auth.users where id = uid;
  if u.id is null or u.email is null or u.email_confirmed_at is null then return 0; end if;

  -- The customers mirror normally exists (handle_new_user); make sure before the FK update.
  insert into customers (id, email, full_name)
  values (u.id, u.email, u.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;

  update orders set customer_id = u.id
  where customer_id is null and lower(email) = lower(u.email);
  get diagnostics n = row_count;

  if n > 0 and not exists (select 1 from addresses where customer_id = u.id) then
    select o.shipping_address into addr
    from orders o
    where o.customer_id = u.id and o.delivery_method <> 'pickup'
      and coalesce(o.shipping_address->>'line1', '') <> ''
      and coalesce(o.shipping_address->>'city', '') <> ''
      and coalesce(o.shipping_address->>'phone', '') <> ''
      and coalesce(o.shipping_address->>'full_name', '') <> ''
    order by o.created_at desc
    limit 1;
    if addr is not null then
      insert into addresses (customer_id, label, full_name, phone, line1, line2, city, postal_code, country, is_default)
      values (u.id, 'Home', addr->>'full_name', addr->>'phone', addr->>'line1', nullif(addr->>'line2', ''),
              addr->>'city', nullif(addr->>'postal_code', ''), coalesce(nullif(addr->>'country', ''), 'LK'), true);
    end if;
    update customers set phone = coalesce(phone, nullif(addr->>'phone', '')) where id = u.id and addr is not null;
  end if;
  return n;
end;
$$;
revoke all on function attach_guest_orders(uuid) from public, anon, authenticated;

-- Signed-in caller claims their own guest orders (no-op unless their email is verified).
create or replace function claim_guest_orders() returns int
language sql security definer set search_path = public as $$
  select case when auth.uid() is null then 0 else attach_guest_orders(auth.uid()) end;
$$;
revoke all on function claim_guest_orders() from public, anon;
grant execute on function claim_guest_orders() to authenticated;

-- Fires when an account becomes verified: on insert when confirmations are off (already
-- confirmed), or when the verification link sets email_confirmed_at. Named so it sorts after
-- on_auth_user_created (same-event triggers fire alphabetically), though the function also
-- ensures the customers row itself.
create or replace function handle_user_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null
     and (tg_op = 'INSERT' or old.email_confirmed_at is null or old.email is distinct from new.email) then
    perform attach_guest_orders(new.id);
  end if;
  return new;
end;
$$;
drop trigger if exists on_auth_user_verified on auth.users;
create trigger on_auth_user_verified
  after insert or update of email_confirmed_at, email on auth.users
  for each row execute function handle_user_verified();
