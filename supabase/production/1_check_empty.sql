-- Production step 1: read-only. Run BEFORE the migrations, in the new project's SQL editor.
-- Every row must say ok = true. If any row is false, stop: this is not an empty project.
select 'no tables in public' as check, count(*) = 0 as ok, count(*)::text as found
  from pg_tables where schemaname = 'public'
union all
select 'no user accounts', count(*) = 0, count(*)::text from auth.users
union all
select 'no storage buckets', count(*) = 0, count(*)::text from storage.buckets;
