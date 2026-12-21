#!/usr/bin/env bash
# Creates throwaway certificates, passwords and the catalog seed in .local/load (git-ignored).
set -euo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
out=.local/load; mkdir -p "$out"

openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=weavelink-load-ca" -keyout "$out/ca.key" -out "$out/ca.crt" 2>/dev/null
openssl req -newkey rsa:2048 -nodes -subj "/CN=db" -keyout "$out/db.key" -out "$out/db.csr" 2>/dev/null
echo "subjectAltName=DNS:db" > "$out/san.ext"
openssl x509 -req -days 30 -in "$out/db.csr" -CA "$out/ca.crt" -CAkey "$out/ca.key" -CAcreateserial -extfile "$out/san.ext" -out "$out/db.crt" 2>/dev/null

web=$(openssl rand -hex 24)
staff=$(openssl rand -hex 32)
printf 'POSTGRES_PASSWORD=%s\nWEB_PASSWORD=%s\nSTAFF_TOKEN_HASH=%s\n' "$(openssl rand -hex 24)" "$web" "$(printf %s "$staff" | sha256sum | cut -d' ' -f1)" > "$out/db.env"
printf 'STAFF_TOKEN=%s\n' "$staff" > "$out/k6.env"
printf 'DATABASE_URL=postgres://weavelink_web:%s@db:5432/postgres\nAUTH_TOKEN_DERIVATION_KEY=%s\nSTOREFRONT_ORIGIN=http://storefront:3000\nSTAFF_ORIGIN=http://staff:3000\nMETRICS_PORT=9464\n' "$web" "$(openssl rand -hex 32)" > "$out/app.env"

# The bootstrap generator only matches the seed files of its own commit.
src="$out/src"; mkdir -p "$src"
git archive fb967d1 data/seed tools/check_catalog_seed.py apps/storefront/demo-assets | tar x -C "$src"
(cd "$src" && python tools/check_catalog_seed.py --apply-demo) > "$out/seed.sql"
echo "Ready: $out"
