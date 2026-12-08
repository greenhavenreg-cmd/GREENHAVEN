#!/usr/bin/env bash
set -euo pipefail
: "${RUN655_TEST_DATABASE_URL:?Set RUN655_TEST_DATABASE_URL to a disposable PostgreSQL database}"
: "${RUN655_DISPOSABLE_CONFIRM:?Set RUN655_DISPOSABLE_CONFIRM=YES only for a disposable database}"
[[ "$RUN655_DISPOSABLE_CONFIRM" == "YES" ]] || { echo 'Set RUN655_DISPOSABLE_CONFIRM=YES only for a disposable database' >&2; exit 2; }
[[ "${RUN655_TEST_DISPOSABLE_DB:-}" == "YES" ]] || { echo 'Set RUN655_TEST_DISPOSABLE_DB=YES only after confirming this is a throwaway database' >&2; exit 2; }
command -v psql >/dev/null || { echo 'psql is required' >&2; exit 2; }
command -v pgbench >/dev/null || { echo 'pgbench is required' >&2; exit 2; }
DB="$RUN655_TEST_DATABASE_URL"
P="$(cd "$(dirname "$0")/.." && pwd)"
PENDING="$(psql "$DB" -XAtqc "select count(*) from public.gh_domain_outbox where status in ('pending','processing')")"
if [[ "$PENDING" != "0" ]]; then
  echo "Refusing to run: disposable DB already has $PENDING pending/processing outbox rows" >&2
  exit 3
fi
RUN_ID="$(node -e 'console.log(require("node:crypto").randomUUID())')"
psql "$DB" -Xv ON_ERROR_STOP=1 -v run_id="$RUN_ID" -v RUN655_DISPOSABLE_CONFIRM="$RUN655_DISPOSABLE_CONFIRM" <<'SQL'
CREATE SCHEMA IF NOT EXISTS run655_test;
DROP TABLE IF EXISTS run655_test.claims;
DROP TABLE IF EXISTS run655_test.enqueue_results;
DROP TABLE IF EXISTS run655_test.notification_results;
CREATE TABLE run655_test.claims (
  run_id uuid NOT NULL,
  worker_id text NOT NULL,
  event_id uuid NOT NULL,
  lease_token uuid NOT NULL,
  duplicate_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (run_id,event_id)
);
CREATE TABLE run655_test.enqueue_results (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_id uuid NOT NULL,
  worker_id text NOT NULL,
  event_id uuid NOT NULL
);
CREATE TABLE run655_test.notification_results (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_id uuid NOT NULL,
  worker_id text NOT NULL,
  notification_id text NOT NULL
);
SQL
# 8 concurrent sessions each retry the same enqueue 8 times (64 calls, one durable event).
pgbench "$DB" -n -c 8 -j 8 -t 8 -D "run_id=$RUN_ID" -f "$P/supabase/tests/run655_pgbench_enqueue_concurrently.sql"
DEDUPE="$(psql "$DB" -XAtqc "select count(*)||':'||count(distinct event_id) from run655_test.enqueue_results where run_id='$RUN_ID'::uuid")"
if [[ "$DEDUPE" != "64:1" ]]; then
  echo "RUN655 concurrent enqueue acceptance failed: expected 64 calls / 1 event; got $DEDUPE" >&2
  exit 4
fi
NOTIFICATION_DEDUPE="$(psql "$DB" -XAtqc "select count(*)||':'||count(distinct notification_id) from run655_test.notification_results where run_id='$RUN_ID'::uuid")"
if [[ "$NOTIFICATION_DEDUPE" != "64:1" ]]; then
  echo "RUN655 concurrent notification dedupe failed: expected 64 calls / 1 notification; got $NOTIFICATION_DEDUPE" >&2
  exit 6
fi
# Mark the single dedupe fixture complete so the 500-claim test is isolated.
psql "$DB" -Xv ON_ERROR_STOP=1 -v run_id="$RUN_ID" -v RUN655_DISPOSABLE_CONFIRM="$RUN655_DISPOSABLE_CONFIRM" <<'SQL'
UPDATE public.gh_domain_outbox SET status='published',published_at=now(),lease_token=NULL,lease_expires_at=NULL
WHERE idempotency_key='run655-concurrent-dedupe:'||:'run_id';
INSERT INTO public.gh_domain_outbox(aggregate_type,aggregate_id,event_type,payload,idempotency_key,max_attempts)
SELECT 'run655_test','run655-concurrency-'||g,'run655.concurrency.fixture',jsonb_build_object('fixture',true),
       'run655-concurrency:'||:'run_id'||':'||g,12
FROM generate_series(1,500) AS g;
SQL
# 8 workers claim in parallel; SKIP LOCKED must ensure a single unexpired owner per event.
pgbench "$DB" -n -c 8 -j 8 -t 8 -D "run_id=$RUN_ID" -f "$P/supabase/tests/run655_pgbench_claim_concurrently.sql"
RESULT="$(psql "$DB" -XAtqc "select count(*)||':'||coalesce(sum(duplicate_count),0) from run655_test.claims where run_id='$RUN_ID'::uuid")"
if [[ "$RESULT" != "500:0" ]]; then
  echo "RUN655 concurrent claim acceptance failed: expected 500 unique claims and 0 duplicate claims; got $RESULT" >&2
  exit 5
fi
echo "RUN655 concurrent database acceptance passed: 64 duplicate enqueue calls -> 1 event; 64 notification RPC calls -> 1 notification; 8 workers claimed 500 unique events with 0 duplicate leases"
# Disposable-only cleanup; do not run this harness against Testnet or production.
psql "$DB" -Xv ON_ERROR_STOP=1 -v run_id="$RUN_ID" -v RUN655_DISPOSABLE_CONFIRM="$RUN655_DISPOSABLE_CONFIRM" <<'SQL'
DELETE FROM public.gh_social_notifications
WHERE recipient_user_id='run655-concurrent-notify-user'
  AND dedupe_key='run655-concurrent-notify:'||:'run_id';
DELETE FROM public.gh_domain_outbox
WHERE idempotency_key='run655-concurrent-dedupe:'||:'run_id'
   OR idempotency_key LIKE 'run655-concurrency:'||:'run_id'||':%';
DROP SCHEMA run655_test CASCADE;
SQL
