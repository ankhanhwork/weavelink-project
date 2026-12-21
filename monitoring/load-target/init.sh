#!/bin/sh
set -eu
run() { psql -v ON_ERROR_STOP=1 -q -U postgres -d postgres "$@" >/dev/null; }

# The parts of hosted Supabase that the migrations reference.
run <<'SQL'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
create schema storage;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
SQL

# Some files reference tables created by later ones, so failures are retried after each success.
deferred=""
retry() {
  still=""
  for f in $deferred; do
    if run -1 -f "$f" 2>/dev/null; then echo "applied late $(basename "$f")"; else still="$still $f"; fi
  done
  deferred="$still"
}
for file in /migrations/*.sql; do
  if run -1 -f "$file" 2>/dev/null; then retry; else deferred="$deferred $file"; echo "deferred $(basename "$file")"; fi
  # Same position as the original catalog bootstrap: empty catalog, guards in place.
  case "$file" in *_catalog_context_expiry.sql) run -f /seed/catalog.sql ;; esac
done
for file in $deferred; do
  case "$file" in
    # Duplicate of a policy from 20261108140000; admin-only.
    *_design_admin_idempotency.sql) echo "skipped $(basename "$file")" ;;
    # Data-only changes to products that exist only in the class project.
    *_mfg04_p1_empty_category_products.sql|*_batch_products.sql|*_catalog_print_zones.sql) echo "skipped $(basename "$file")" ;;
    *) run -1 -f "$file" ;; # prints the error and stops
  esac
done

run -f /seed/catalog-50.sql
run -c "alter role weavelink_web login password '$WEB_PASSWORD'"
