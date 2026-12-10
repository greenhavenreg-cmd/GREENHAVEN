# RUN594 — Phase 7 atomic matching boundary and Phase 8 kickoff

Date: 2026-12-03  
Source: RUN593 (`0.338.225`)  
Candidate: RUN594 (`0.338.226`)  
Disposition: review-only source candidate. Phase 7 is **not certified closed** by this increment.

## Implemented in RUN594

- Replaced the route-level block preflight with database-owned enforcement in `ghc_match_signal_upsert`.
- Added a transaction-scoped advisory lock keyed by the canonical unordered user pair.
- Updated `gh_block_set` to acquire the identical pair lock before block/unblock mutation.
- The match RPC checks both block directions while holding the lock and only then upserts the signal.
- Blocking removes existing match signals in both directions as well as follows, preventing stale mutual-match state from surviving a block.
- Blocked RPC failures map to HTTP 403; invalid pair/signal failures map to HTTP 400; infrastructure failures remain fail-closed.
- Added source gates and registered the atomic-boundary checker in static and prebuild verification.

## Verification performed

- RUN594 atomic boundary source gate: 6/6 PASS.
- RUN593/RUN594 matching boundary regression gate: 5/5 PASS.
- RUN592 Phase 6 closeout / Phase 7 start gate: 21/21 PASS.
- Runtime environment observed during packaging: Node `v22.16.0`; dependencies were not installed. The required Node.js `24.15.0` dependency-backed build and runtime suites were therefore not run.
- Migration was authored but not applied to Supabase. No live database, Testnet, Mainnet, wallet, reward, or payment state was changed.

## Phase 7 workstream disposition

The Phase 7 start document defines seven workstreams. RUN594 closes one important concurrency gap but does not by itself complete the programme:

| Workstream | RUN594 disposition | Remaining evidence required |
|---|---|---|
| Discovery eligibility and privacy | Existing server-authoritative discovery and inbox privacy remain in place; not re-certified here | Two-account/device tests across people, creators, posts, videos, community, events and services; mute/block/visibility/deletion checks |
| Search quality and integrity | Durable rate limiting, fail-closed sources and no-store behavior verified by RUN592 gate | Shared normalization, deterministic cursor pagination, dedupe and category parity under concurrent inserts |
| Matching lifecycle | Atomic block-vs-signal write boundary implemented | Idempotency/retry, pass/undo/expiry policy, mutual-match transition atomicity and recovery tests |
| Ranking and recommendations | Existing explainable feature engine retained | Feature provenance/weights, freshness, privacy/fairness evaluation, truthful explanation UX and bias regression tests |
| Connection intent and graph | Existing follow/block/mute/connect/match domains retained | Canonical graph semantics and cross-domain consistency tests; resolve duplicate/conflicting edges |
| Cross-surface discovery | Existing domain adapters and surfaces retained | Shared source contracts, consistent eligibility and result identity across all surfaces |
| Quality and abuse controls | Durable rate-limit and fail-closed controls retained | Scraping/enumeration/spam tests, accessibility, latency/load and ranking fairness acceptance |

Accordingly, Phase 7 remains **open** until the remaining evidence is implemented and accepted. This is deliberate: source assertions are not represented as live runtime or production acceptance.

## Phase 8 kickoff — Relationships, Rewards and Financial Readiness

Phase 8 follows the repository's harmonized programme register, not older standalone documents that reused the same phase number. Its coordinated workstreams are:

1. Profile and matching: canonical relationship semantics, actor/session authority, multi-account and multi-device consistency.
2. Rewards and verified missions: server-verified proofs, idempotent achievements, no client-authoritative reward amount or owner.
3. Unified earnings dashboard: read-model only; distinguish available, pending, reserved and paid.
4. Wallet history: user-scoped PI intent history and separate GHC ledger history, with stale-snapshot and no-store handling.
5. Cross-domain settlement: preserve independent payment, order, seller proceeds, platform fee, membership spend and entitlement evidence.
6. Notifications and session trust: durable delivery state, deduplication, recovery and session-bound security summaries.

### Phase 8 first implementation sequence

- P8.1: relationship graph contract inventory and canonical edge/state matrix (follow, connection request, connection, match, block, mute, collaboration).
- P8.2: rewards/mission proof and idempotency audit; no minting or ledger mutation in this kickoff.
- P8.3: earnings and wallet read-model parity, preserving PI/GHC separation.
- P8.4: cross-domain settlement and notification recovery acceptance.

No Phase 8 production behavior is activated in RUN594. Phase 8 is formally started as a source-audited workstream only.

## Release boundaries

No GitHub push, Vercel deployment, migration application, provider activation, financial execution, or production acceptance is claimed. RUN547 (`0.338.200`) remains the last accepted baseline unless the user's release process records a later approval.
