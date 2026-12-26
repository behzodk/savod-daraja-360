#!/usr/bin/env bash
# Applies the migrations to a throwaway local Postgres and proves that teachers are isolated.
# Uses its own cluster on a unix socket in a temporary directory; no running server is touched.
#   PG_BIN=/path/to/postgres/bin supabase/tests/run.sh
set -euo pipefail

PG_BIN="${PG_BIN:-/Library/PostgreSQL/18/bin}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# Socket paths are limited to about 100 bytes, which the default macOS TMPDIR nearly fills.
dir="$(mktemp -d /tmp/savod-rls.XXXXXX)"

cleanup() {
  "$PG_BIN/pg_ctl" -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true
  case "$dir" in /tmp/savod-rls.??????) rm -rf -- "$dir" ;; esac
}
trap cleanup EXIT

# Ignore any connection settings of the caller, so nothing can point at another server.
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGPASSWORD PGPASSFILE PGOPTIONS PGDATA PGPORT
export PGHOST="$dir" PGUSER=postgres PGDATABASE=postgres LC_ALL=C

"$PG_BIN/initdb" -D "$dir/data" -U postgres -A trust -E UTF8 --no-sync >"$dir/initdb.log" 2>&1 ||
  { cat "$dir/initdb.log"; exit 1; }
"$PG_BIN/pg_ctl" -D "$dir/data" -l "$dir/server.log" -w -t 30 \
  -o "-c listen_addresses='' -c unix_socket_directories='$dir' -c fsync=off" start >/dev/null ||
  { cat "$dir/server.log"; exit 1; }

psql() { "$PG_BIN/psql" -X -q -v ON_ERROR_STOP=1 "$@"; }

# The parts of Supabase the migration relies on.
psql <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
SQL

for migration in "$here"/../migrations/*.sql; do psql -f "$migration"; done
psql -f "$here/rls.sql"

# Quota under real concurrency: 60 calls over 12 connections must yield exactly 40.
teacher=cccccccc-cccc-4ccc-8ccc-cccccccccccc
psql -c "insert into auth.users values ('$teacher', 'c@test')" \
  -c "insert into savod.profiles (owner_id, speech_consent_at) values ('$teacher', now())"
pids=()
for i in $(seq 12); do
  for _ in 1 2 3 4 5; do echo "select savod.claim_transcription() ->> 'allowed';"; done |
    PGOPTIONS="-c role=authenticated -c request.jwt.claim.sub=$teacher" \
      "$PG_BIN/psql" -X -q -At -v ON_ERROR_STOP=1 >"$dir/claims.$i" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
allowed="$(cat "$dir"/claims.* | grep -c '^true$' || true)"
refused="$(cat "$dir"/claims.* | grep -c '^false$' || true)"
if [ "$allowed" != 40 ] || [ "$refused" != 20 ]; then
  echo "FAIL quota under concurrency: $allowed allowed, $refused refused (expected 40 and 20)"
  exit 1
fi
echo "ok   quota under concurrency: 40 of 60 parallel calls allowed"
echo "All database checks passed."
