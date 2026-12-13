# RUN598 — Phase 7 matching transactional notification recovery

Version: `0.338.230`  
Baseline: RUN597 (`0.338.229`)  
Status: source implementation candidate; database migration intentionally unapplied.

## Delivered

- Matching signal persistence and notification-event enqueue are now defined in the same `ghc_match_signal_upsert` PostgreSQL transaction.
- The migration installs the repository's reviewed transactional-outbox primitives: idempotent enqueue, leased claims using `SKIP LOCKED`, heartbeat, fenced acknowledgement, retry/backoff, dead-letter and audited replay.
- The matching HTTP route no longer attempts notification creation after the signal write. It reports the event as queued only after the atomic RPC succeeds.
- A cron-secret-protected worker delivers matching notifications through the existing notification RPC and the leased outbox transport.
- Reverse-signal read failures and notification failures throw retryable errors so the outbox releases the lease for retry.
- Mutual matches notify both participants with recipient-scoped deduplication keys.
- Existing canonical pair advisory locking and bilateral block enforcement are retained.

## Deferred by programme instruction

`supabase/migrations/20261203220000_run598_phase7_matching_transactional_outbox.sql` is prepared but NOT applied. No Supabase migration, database mutation, deployment, Git push, or financial operation was performed. Apply only after Phase 10 through the reviewed Testnet workflow.

## Verification

- `scripts/check-run598-phase7-matching-outbox.mjs`: 10/10 source contract checks.
- `scripts/check-run595-match-notification-recovery.mjs`: 7/7 updated regression checks.
- RUN594 atomic match/block checks: 6/6.
- RUN596 keyset search checks: 12/12.
- RUN597 mute/privacy checks: 7/7.
- Phase 7/8 harmonization checks: 8/8.

These are source-level checks. SQL execution/rehearsal, Node 24.15.x dependency-backed typecheck/lint/build, live worker scheduling, and two-account Testnet acceptance remain outstanding.
