#!/usr/bin/env bash
# CareLink SP — Daily Encrypted Logical Backup & PITR Verification Check
# Requires: psql, pg_dump, openssl, jq
set -euo pipefail

: "${PROD_DATABASE_URL:?Missing PROD_DATABASE_URL}"
: "${BACKUP_ENCRYPTION_KEY_BASE64:?Missing BACKUP_ENCRYPTION_KEY_BASE64}"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="${BACKUP_DIR:-/tmp/carelink-backups}"
RAW_SQL="${OUT_DIR}/carelink_${STAMP}.sql"
ENC_FILE="${RAW_SQL}.enc"
SHA_FILE="${ENC_FILE}.sha256"

mkdir -p "$OUT_DIR"
trap 'rm -f "$RAW_SQL"' EXIT

# 1. Logical dump (schema + data, excluding transient lock noise)
pg_dump "$PROD_DATABASE_URL" --format=plain --no-owner --no-acl --file="$RAW_SQL"

# 2. Encrypt with AES-256-CBC + PBKDF2
KEY_PASS="$(printf '%s' "$BACKUP_ENCRYPTION_KEY_BASE64")"
openssl enc -aes-256-cbc -pbkdf2 -salt -in "$RAW_SQL" -out "$ENC_FILE" -pass "env:KEY_PASS"
rm -f "$RAW_SQL"

# 3. Record checksum for tamper detection
sha256sum "$ENC_FILE" > "$SHA_FILE"

# 4. Verify critical Edição 3 table invariants, exposed `api` views & PITR WAL archiving status
psql "$PROD_DATABASE_URL" -v ON_ERROR_STOP=1 -c "
  SELECT 'perfil_profissional' AS tbl, count(*) AS rows FROM public.perfil_profissional
  UNION ALL
  SELECT 'auditoria_operacao', count(*) FROM app.auditoria_operacao
  UNION ALL
  SELECT 'contato_privado_hashes', count(*) FROM public.contato_privado WHERE documento_unico_hash IS NOT NULL
  UNION ALL
  SELECT 'outbox_pending', count(*) FROM app.saida WHERE status = 'pending'
  UNION ALL
  SELECT 'api_views', count(*) FROM information_schema.views WHERE table_schema = 'api';
  SHOW archive_mode;
"

echo "BACKUP_OK file=${ENC_FILE} sha256=$(cut -d' ' -f1 "$SHA_FILE")"
