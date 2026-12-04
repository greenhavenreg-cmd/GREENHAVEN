# RUN601 — Phase 9 creator reward funding actor boundary

**Package:** `gh-connect@0.338.233`  
**Parent:** RUN600 / `0.338.232`  
**Status:** Source implementation increment; not release certification.

## Change

The privileged creator reward-pool funding route previously accepted `operatorId` from request JSON. Although the request also required a purpose-specific operator key and the database RPC checked that the supplied ID was enabled, the API allowed the key holder to claim another enabled operator's identity. The route now resolves the canonical server-authenticated GreenHaven user, rejects missing and development-token identities, retains the purpose-specific operator key, and passes only `auth.userId` to the existing atomic funding RPC. The client can no longer choose the ledger actor.

Amount/reference validation, fail-closed durable rate limiting, service-role RPC transport, no-store responses, and the database's enabled-operator allowlist remain intact. No SQL or migration changes were made.

## Verification

- RUN601 actor-boundary contract: 10/10.
- RUN600 Treasury audit identity: 10/10.
- Phase 9 wallet transaction integration: 41/41.
- Phase 9 membership release gate: 16/16.
- Phase 9 Pi intent security: 19/19.
- Phase 9 Marketplace transformation: 20/20.
- Phase 9 charity/utility: 10/10.
- Coordinated identity/onboarding/storage acceptance: 24/24.

## Remaining Phase 9 acceptance

This closes one source-level actor-impersonation gap; it does not close Phase 9 as a whole. Operator human-session/step-up attribution across all privileged routes, immutable audit coverage, moderation case lifecycle, privacy-safe analytics aggregation, worker operations, health/readiness semantics, incident/reconciliation drills, supported Node 24.15.x dependency-backed checks, and Testnet multi-role acceptance remain open. Database migrations remain unapplied until after Phase 10, as instructed.

No live financial action, Supabase mutation, Git push, or deployment was performed. Production is not approved.
