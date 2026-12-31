#!/bin/sh
# Rebuilds a throwaway local database and tries to break the access rules. Needs Postgres and PGHOST/PGPORT/PGUSER.
set -e; cd "$(dirname "$0")/.."
psql -qd postgres -c 'drop database if exists dash' -c 'create database dash'
psql -qd postgres -c 'drop role if exists anon' -c 'drop role if exists authenticated' -c 'drop role if exists service_role' 
export PGDATABASE=dash
psql -qv ON_ERROR_STOP=1 -f tests/local_auth.sql $(for m in supabase/migrations/*.sql; do printf -- '-f %s ' "$m"; done)
python3 scripts/seed_sql.py "${DATA:-tests/fixture.json}" | psql -qv ON_ERROR_STOP=1 -c "insert into admins values ('00000000-0000-0000-0000-0000000000a1')" -c "insert into viewers values ('00000000-0000-0000-0000-0000000000c3')" -f -
[ -z "$EXTRA" ] || python3 scripts/seed_sql.py "$EXTRA" | psql -qv ON_ERROR_STOP=1 -f -
psql -qf tests/access.sql | grep . | tee /tmp/access.txt; ! grep -q FAIL /tmp/access.txt
