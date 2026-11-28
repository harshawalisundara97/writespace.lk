-- AUD-02 (audit SEC-03). `cust_self_update` lets a customer update any column of their own
-- customers row, so they could clear `is_blocked` or rewrite `email` (used for staff invites,
-- reminders, alerts). Pin those columns for customer-JWT updates. The service role (no
-- auth.uid()), staff/admins (is_admin()) and nested trigger updates (pg_trigger_depth() > 1,
-- e.g. the guest-order claim on auth.users) pass through, like reviews_guard_customer_update.
create or replace function customers_guard_self_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if pg_trigger_depth() = 1 and auth.uid() is not null and not is_admin() then
    new.id         := old.id;
    new.email      := old.email;
    new.is_blocked := old.is_blocked;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists t_customers_guard_self_update on customers;
create trigger t_customers_guard_self_update before update on customers
  for each row execute function customers_guard_self_update();
