-- Production step 5: make ONE existing, email-verified account the first admin.
-- Create the account in Supabase > Authentication > Users first; you choose its password there.
-- Replace the address on the marked line. Never put a password or key in this file, and don't commit your edit.
-- It stops without changing anything if an admin already exists, or the account is missing or unverified.
do $$
declare
  owner_email text := 'REPLACE-WITH-OWNER-EMAIL';   -- <-- change this line only
  uid uuid;
begin
  lock table public.admin_users in share row exclusive mode;
  if exists (select 1 from public.admin_users where role = 'admin') then
    raise exception 'An admin already exists. Add staff from Admin > Staff instead.';
  end if;
  select id into uid from auth.users where lower(email) = lower(btrim(owner_email)) and email_confirmed_at is not null;
  if uid is null then
    raise exception 'No verified account with that email. Create it in Authentication > Users first.';
  end if;
  insert into public.admin_users (id, role) values (uid, 'admin')
    on conflict (id) do update set role = 'admin';
  insert into public.audit_logs (actor, action, entity, entity_id, after)
    values (uid, 'staff.first_admin', 'admin_users', uid::text, '{"role":"admin"}');
end $$;
select count(*) as admins from public.admin_users where role = 'admin';   -- must be 1
