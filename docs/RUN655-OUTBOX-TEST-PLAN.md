# RUN655 outbox database acceptance

**Version:** `0.338.267`  
**Status:** historical test plan; use RUN656 validation report for current source status.

Run only against a disposable PostgreSQL/Supabase database that has migrations through
RUN655 applied. Do not point the concurrency script at Testnet or production.

## 1. Domain producer, rollback and worker recovery

```bash
psql "$RUN655_TEST_DATABASE_URL" -Xv ON_ERROR_STOP=1 \
  -v RUN655_DISPOSABLE_CONFIRM=YES \
  -f supabase/tests/run655_atomic_outbox_acceptance.sql
```

Expected terminal notice: `RUN655 acceptance passed: 13 event types, idempotency,
rollback, lease recovery, retry, dead-letter replay and ack`.

The script is enclosed in `BEGIN`/`ROLLBACK`, so its fixture data does not persist.
It checks all 13 event types from actual trigger-driven mutations, duplicate enqueue
identity, rollback of an event inserted in a failed subtransaction, expired lease
reclaim with a new token, retry, dead-letter transition, audited replay and ack.

## 2. Concurrent worker claims

```bash
export RUN655_TEST_DATABASE_URL='postgresql://.../throwaway_db'
export RUN655_DISPOSABLE_CONFIRM=YES
export RUN655_TEST_DISPOSABLE_DB=YES
scripts/test-run655-outbox-concurrency.sh
```

The harness requires two explicit disposable-database confirmations and refuses to
start when the database already has pending or processing outbox rows. It first runs
64 identical outbox enqueue calls and 64 identical social-notification RPC calls across
8 clients; each group must return one stable ID. The social-notification race uses the
new `community_invite` type to verify the type constraint and concurrent dedupe path. It then seeds 500 events and runs 8 pgbench clients concurrently. It passes only
when all 500 distinct events are claimed and no event is claimed twice during the
unexpired lease window. Successful runs remove their test schema and test outbox rows.

Expected output: `RUN655 concurrent database acceptance passed: 64 duplicate enqueue calls -> 1 event; 64 notification RPC calls -> 1 notification; 8 workers claimed 500 unique events with 0 duplicate leases`.

## 3. Interpretation

Static source checks do not substitute for these database tests. A successful local
SQL test also does not prove Pi provider callbacks, Android/Pi Browser delivery,
notification deduplication across legacy bridges, or production scheduler behavior.
Those remain separate acceptance gates.
