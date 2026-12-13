# Release summary — RUN599

Version 0.338.231 hardens RUN598 matching outbox delivery against stale queued signals and bilateral blocks. It also makes event idempotency keys transition-aware.

## Phase 7/8 source gate results

All available Phase 7 and Phase 8 source-contract scripts in this candidate passed:

- Phase 7 gates: harmonization 8/8; A2U 11/11; community cache isolation 12/12; governance 10/10; identity 13/13; marketplace 15/15; Pi identity/withdrawal 10/10; premium profile 9/9; runtime 25/25; social 24/24; treasury completion 16/16; treasury operations 11/11.
- Phase 8 gates: settlement 8/8; earnings 13/13; profile/matching 14/14; rewards entry 18/18; rewards history 20/20; rewards release 15/15; trust/notifications 9/9; verified missions 31/31; wallet history 20/20.
- Discovery/matching regression gates: RUN592 21/21; RUN593 5/5; RUN594 6/6; RUN595 7/7; RUN596 12/12; RUN597 7/7; RUN598/RUN599 12/12.

These are static/source checks, not end-to-end acceptance. Phase 7 recommendation quality/fairness evaluation, unified relationship graph acceptance, cross-surface discovery integration, live SQL rehearsal, and two-account privacy/fault-injection tests are still open. Phase 8 live Testnet financial and external settlement evidence is also outstanding.

## Deferred by instruction

Supabase migrations remain prepared but unapplied until after Phase 10. No database mutation, deployment, Git push, production/Mainnet operation, or financial execution occurred.

## Runtime validation boundary

The available container is Node v22.16.0 and has no installed `node_modules`; the project requires Node 24.15.x. Dependency-backed typecheck, lint and production build were therefore not run.
