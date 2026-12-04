# RUN599 — Phase 7 outbox stale-state and idempotency guard

Version: `0.338.231`  
Baseline: RUN598 (`0.338.230`)  
Status: source implementation candidate; migration remains unapplied by programme instruction.

## Changes

- Matching outbox delivery now re-reads the actor's current signal, reverse interest, and bilateral block state before sending notifications.
- Events superseded by a pass or invalidated by a block are acknowledged without notifying either account.
- Unavailable authoritative state remains retryable; it is not interpreted as an empty or safe state.
- Matching outbox idempotency keys now include the signal type, so a legitimate like-to-superlike transition does not conflict with the earlier event's payload while duplicate retries remain deduplicated.

## Verification

- RUN598 outbox contract: 12/12 source checks pass, including the new stale-state, block and signal-transition checks.
- Phase 7 and Phase 8 source gates are re-run for this candidate; results are recorded in the release summary.

## Boundaries

The matching outbox migration is prepared but unapplied. SQL execution, worker runtime scheduling, database concurrency/fault injection, and two-account Testnet acceptance remain unverified. No Supabase migration, deployment, Git push, production or Mainnet mutation occurred.
