# RUN654 — Domain outbox dispatch and verified event safeguards

**Version:** `0.338.266`  
**Date:** 2026-12-07  
**Base:** RUN653 (`0.338.265`)  
**Status:** Source-only review candidate; not production-certified.

## Thirty implemented capabilities and safeguards

### Thirteen typed event routes
1. Community invitation created.
2. Community membership approved.
3. Community membership removed.
4. GH Chat message sent.
5. GH Chat group invitation.
6. GH Chat message recalled.
7. GHC transfer completed.
8. GHC transfer reversed.
9. Reward claim completed.
10. Membership entitlement activated.
11. Membership entitlement renewed.
12. Pi payment intent completed.
13. Pi payment intent refunded.

### Seventeen dispatch and integrity safeguards
14. Explicit event-type allowlist; unknown event types are rejected.
15. Aggregate-type/event-type pairing validation.
16. UUID validation for immutable outbox event identity.
17. Bounded idempotency-key validation.
18. Recipient identity required from the trusted outbox payload.
19. Actor identity required from the trusted outbox payload.
20. Bounded resource identifier validation.
21. Self-notification suppression.
22. Fixed server-authored notification title and body; payload text cannot inject copy.
23. Stable notification dedupe key derived from immutable event ID and recipient.
24. GHC transfer requires explicit GHC asset identity.
25. GHC transfer requires committed ledger status and verified transaction reference.
26. Reward claim requires a committed transaction and explicit GHC/PI asset identity.
27. Membership notice requires active entitlement and purchase reference; Pi/GHC sources require their respective verification evidence.
28. Pi payment notices require the exact completed/refunded state and provider verification ID.
29. Financial amount data is not copied into notifications; the consumer performs no wallet, ledger, reward or entitlement mutation.
30. All domain event types share the existing matching outbox worker registry, preventing competing workers from claiming and dead-lettering each other's event types; delivery failure returns to the existing lease/backoff retry policy.

## Important integration boundary

This batch adds a strict consumer and worker route registry. It does **not** claim that every listed service mutation now enqueues these events. The existing `gh_domain_outbox` primitives are a separate, review-gated migration lineage. Each producer must call `gh_outbox_enqueue` inside the same database transaction as its authoritative domain mutation. Enqueuing after the transaction would not be atomic and is intentionally not implemented. No new migration was created or applied, and no Supabase database was changed.

The new social outbox route is a compatibility alias to the existing matching worker. Both routes therefore use one claim pool and one handler registry. Configure only one scheduler entry in production to avoid unnecessary duplicate polling; concurrent claims remain protected by `SKIP LOCKED` leases.

## Validation

- RUN654 static domain-outbox checks: 30/30.
- RUN653 service-event regression check retained.
- Package and lockfile versions aligned at `0.338.266`.
- Full dependency-backed typecheck, lint, production build, database integration, concurrent worker test and browser/device E2E remain unverified in this environment.
- No GitHub push, Vercel deployment or Supabase mutation performed.

## Release authority

RUN547 (`0.338.200`) remains the accepted baseline. RUN654 is a source-only candidate derived from RUN653; it is not accepted or production-certified.
