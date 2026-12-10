#!/usr/bin/env bash
set -euo pipefail
: "${RUN656_TEST_DATABASE_URL:?Set RUN656_TEST_DATABASE_URL to a disposable PostgreSQL database}"
[[ "${RUN656_DISPOSABLE_CONFIRM:-}" == "YES" ]] || { echo "Set RUN656_DISPOSABLE_CONFIRM=YES" >&2; exit 2; }
[[ "${RUN656_TEST_DISPOSABLE_DB:-}" == "YES" ]] || { echo "Set RUN656_TEST_DISPOSABLE_DB=YES" >&2; exit 2; }
command -v psql >/dev/null || { echo "psql is required" >&2; exit 2; }
root="$(cd "$(dirname "$0")/.." && pwd)"
psql "$RUN656_TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f "$root/supabase/tests/run656_relationship_integrity_acceptance.sql"
echo "RUN656 relationship transaction acceptance: PASS"
