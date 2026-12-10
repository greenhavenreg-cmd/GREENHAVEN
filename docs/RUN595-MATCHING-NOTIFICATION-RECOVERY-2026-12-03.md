# RUN595 — Matching notification recovery increment

Date: 2026-12-03  
Source: RUN594 (`0.338.226`)  
Candidate: RUN595 (`0.338.227`)  
Disposition: targeted source hardening; review candidate only.

## Implemented

- Matching now treats a failed reverse-signal lookup as an unavailable matching state, not as evidence that the relationship is non-mutual.
- The API reports that the original signal has already been durably persisted and that retry is safe when mutual-state reconciliation cannot be completed.
- Match-interest and mutual-match notification writes are awaited rather than dispatched fire-and-forget.
- The notification emitter now returns the durable RPC result to callers. Existing callers that do not consume the result remain behaviorally compatible.
- A notification failure is surfaced as retryable HTTP 503 with `signalPersisted: true`; clients can retry the idempotent signal request to reconcile notification delivery.
- Added six source-contract checks to the prebuild check chain.

## Verification

- RUN595 matching notification recovery: 6/6 PASS.
- RUN594 atomic matching/block boundary: 6/6 PASS.
- Full dependency-backed build and runtime suites were not run in this environment. Runtime is Node 22.16.0, while the project requires Node 24.15.0; dependencies are not installed.

## Known limitation

This increment improves retry visibility and safe reconciliation, but it does not yet introduce a dedicated transactional notification outbox/worker. The matching signal and notification remain separate database operations. Phase 7 notification reliability therefore remains open pending an outbox/worker implementation and fault-injection acceptance.

## Database and release boundaries

The RUN594 atomic matching migration remains unapplied. The connected Supabase project has not been positively identified as Testnet, so no remote migration was executed. No production/Testnet database state, wallet, rewards, payments, GitHub branch or Vercel deployment was changed.

Phase 7 remains open. Phase 8 remains active but is not certified complete.
