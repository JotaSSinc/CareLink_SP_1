#!/usr/bin/env bash
# ============================================================================
# CMF 3.1.0 — Guardião de Destino (`guard-destino.sh`)
# Bloqueia migrações, resets ou scripts de teste fora de ambiente local/DEV
# retornando código de saída 2.
# ============================================================================
set -euo pipefail

ENV_NAME="${CARELINK_ENV:-local}"
TARGET_URL="${DATABASE_URL:-${SUPABASE_URL:-}}"
OVERRIDE="${ALLOW_PROD_MIGRATION:-false}"

case "$ENV_NAME" in
  local|dev|development|test)
    ;;
  *)
    if [[ "$OVERRIDE" != "YES_I_KNOW" ]]; then
      echo "GUARD_BLOCKED: CARELINK_ENV='$ENV_NAME' fora de local/DEV." >&2
      exit 2
    fi
    ;;
esac

if [[ -n "$TARGET_URL" ]]; then
  if ! echo "$TARGET_URL" | grep -Eqi '(localhost|127\.0\.0\.1|0\.0\.0\.0|host\.docker\.internal|postgres:5432)'; then
    if [[ "$OVERRIDE" != "YES_I_KNOW" ]]; then
      echo "GUARD_BLOCKED: Destino remoto detectado fora de local/DEV ($TARGET_URL)." >&2
      exit 2
    fi
  fi
fi

echo "GUARD_OK: ambiente='$ENV_NAME' autorizado para operação local/DEV."
exit 0
