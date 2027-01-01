#!/bin/bash
# Database security and order tests: npm run test:db
# Starts its own throwaway Postgres (no network port), applies every migration, tests, and removes it.
# Never connects to Supabase. Needs Postgres 15+ programs (set PGBIN if they aren't found).
set -u; export LC_ALL=C
cd "$(dirname "$0")/../.."
for d in "${PGBIN:-}" /opt/homebrew/opt/postgresql@{17,16,15}/bin /usr/lib/postgresql/{17,16,15}/bin; do [ -x "$d/initdb" ] && B=$d && break; done
[ -z "${B:-}" ] && { echo "Postgres 15+ not found. Set PGBIN."; exit 1; }
T=$(mktemp -d /tmp/wsdb.XXXXXX); trap '"$B/pg_ctl" -D "$T/data" stop -m immediate >/dev/null 2>&1; rm -rf "$T"' EXIT
"$B/initdb" -D "$T/data" -U postgres -A trust >/dev/null
"$B/pg_ctl" -D "$T/data" -o "-k $T -c listen_addresses='' -c max_connections=120 -c fsync=off" -l "$T/log" -w start >/dev/null || { cat "$T/log"; exit 1; }
fail=0
P() { "$B/psql" -h "$T" -U postgres -Atq "$@" 2>&1; }
eq() { if [[ "$2" == "$3" ]]; then echo "  ok   $1"; else echo "  FAIL $1: got [$2] wanted [$3]"; fail=1; fi; }
has() { if [[ "$2" == *"$3"* ]]; then echo "  ok   $1"; else echo "  FAIL $1: got [$2] wanted [$3]"; fail=1; fi; }
P -c "create role anon; create role authenticated; create role service_role bypassrls"
build() { # name, old|new Supabase defaults
  P -c "create database $1"; P -v ON_ERROR_STOP=1 -d "$1" -f tests/db/supabase-stub.sql
  [ "$2" = old ] && P -d "$1" -c "alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on sequences to anon, authenticated, service_role; alter default privileges in schema public grant all on functions to anon, authenticated, service_role"
  for f in supabase/migrations/*.sql; do out=$(P -v ON_ERROR_STOP=1 -d "$1" -1 -f "$f" | grep -E "ERROR") && { echo "  FAIL $f: $out"; fail=1; }; done
}
part() {
  kind=$1; DB=$1; [ "$1" = orders ] && kind=new
  build $DB $kind
  if [ "$1" = orders ]; then
    A=10000000-0000-4000-8000-000000000001
    q() { P -d $DB -c "$1"; }
    as() { P -d $DB -c "set role $1" -c "set request.jwt.claim.sub='$2'" -c "$3"; }
    P -d $DB -c "insert into auth.users(id,email) values('$A','a@example.test')"
    . tests/db/orders.sh
  else
    echo "== $kind project defaults: production check script"
    eq "every row is ok" "$(P -d $DB -f supabase/production/2_verify.sql | grep -v '|t|')" ""
    . tests/db/access.sh
  fi
  [ $fail = 0 ] && echo "PART OK"
}
# Three separate databases, side by side.
for p in new old orders; do part $p > "$T/part.$p" 2>&1 & done; wait
cat "$T/part.new" "$T/part.old" "$T/part.orders"
if [ "$(cat "$T"/part.* | grep -c '^PART OK')" = 3 ]; then echo "ALL OK: $(cat "$T"/part.* | grep -c '^  ok') checks"; else echo "FAILURES"; exit 1; fi
