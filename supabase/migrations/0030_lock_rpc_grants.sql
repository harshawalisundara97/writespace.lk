-- AUD-01 (audit SEC-01, SEC-02).
-- 1) Stock RPCs are SECURITY DEFINER and kept Postgres' default EXECUTE for PUBLIC, so anon/customers
--    could call them via /rest/v1/rpc/*. Only the server (service-role client) calls them.
revoke all on function reserve_stock(jsonb, int)    from public, anon, authenticated;
revoke all on function release_stock(jsonb)         from public, anon, authenticated;
revoke all on function commit_stock(jsonb)          from public, anon, authenticated;
revoke all on function restock(jsonb, uuid)         from public, anon, authenticated;
revoke all on function sweep_expired_reservations() from public, anon, authenticated;
grant execute on function reserve_stock(jsonb, int)    to service_role;
grant execute on function release_stock(jsonb)         to service_role;
grant execute on function commit_stock(jsonb)          to service_role;
grant execute on function restock(jsonb, uuid)         to service_role;
grant execute on function sweep_expired_reservations() to service_role;

-- 2) admin_users writes: staff:write holders could set their own role to admin via PostgREST,
--    skipping checkStaffChange. App writes use the service role; direct writes are admin-only.
drop policy if exists admin_manage_admins on admin_users;
create policy admin_manage_admins on admin_users for all using (is_admin_role()) with check (is_admin_role());
