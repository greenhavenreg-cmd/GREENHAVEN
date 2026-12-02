# Release 0.338.198 — RUN545 Messages Depth & Production Readiness

- Separates direct messages, private groups and Community Chat with canonical explicit conversation classification.
- Adds a dedicated private Groups inbox filter and a functional empty-state create-group action.
- Removes automatic Chat enrollment on thread open and removes the obsolete ensure-member API route; explicit Community Chat join remains a separate operation.
- Account-scopes local message drafts.
- Adds server-backed cursor pagination for older thread history, deduplication, stale-request cancellation and scroll preservation.
- Improves search empty/no-results truth and clears stale results while new searches resolve.
- Adds fail-closed inbox read rate limiting and private authentication-varying response headers.
- Parallelizes independent inbox metadata reads and optimizes blocked-member candidate checks.

Focused RUN545 Messaging contract: 37/37. Existing focused messaging and Community regression suites passed. Full static suite was attempted but stops at an unrelated Community directory width/spacing assertion; Node 24.15.0 dependency-backed build, Android/Pi Browser, Testnet and two-account E2E remain pending. No migration was added or applied; no Git push or Vercel deployment occurred.
