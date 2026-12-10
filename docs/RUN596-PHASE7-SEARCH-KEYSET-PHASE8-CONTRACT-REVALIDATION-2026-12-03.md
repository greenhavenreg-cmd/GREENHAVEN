# RUN596 — Phase 7 search pagination and Phase 8 contract revalidation

Date: 2026-12-03  
Source: RUN595 (`0.338.227`)  
Candidate: RUN596 (`0.338.228`)  
Disposition: source candidate; migration review required; no deployment or database mutation.

## Phase 7 implementation in this increment

- Added append-only migration `20261203200000_run596_phase7_search_keyset.sql` with service-role-only v2 search RPCs for people, posts, videos and creators.
- Added deterministic keyset ordering with a unique ID tie-breaker: profile/creator `updated_at + user_id`, post/video `created_at + id`.
- Preserved server-side public/follower visibility, onboarded/discoverable constraints, self exclusion and bilateral block filtering.
- Added bounded, HMAC-signed opaque cursors. The cursor is bound to the authenticated actor, normalized query and category; tampering, malformed values and cross-account/query reuse are rejected.
- Added `Load more results` to global search. Additional pages append to existing results rather than replacing them.
- Existing legacy RPCs remain intact for other callers. New v2 RPCs have explicit service-role-only grants.
- Search remains private/no-store and retains fail-closed behavior when a requested source is unavailable.

## Phase 8 contract status

The existing Phase 8 source foundations were preserved and revalidated; this increment does not rewrite their financial authorities or claim external settlement acceptance. Focused source checks passed for:

- Profile and matching integrity.
- Rewards entry, daily claim authority and reward release gates.
- Rewards history, verified mission proof and account isolation.
- Notification priority and session trust summary.
- Earnings dashboard and wallet history separation.
- Cross-domain settlement precision and immutable seller proceeds.

These are source-contract checks, not evidence of live provider receipts, Testnet payment execution, payout completion or database migration application.

## Verification

- RUN596 search keyset source contract: 11/11 PASS.
- RUN595 matching notification recovery: 6/6 PASS.
- RUN594 atomic matching/block boundary: 6/6 PASS.
- RUN592 Phase 6 closeout/Phase 7 start: 21/21 PASS.
- Phase 8 profile/matching: 14/14 PASS.
- Phase 8 rewards entry: 18/18 PASS.
- Phase 8 rewards history: 20/20 PASS.
- Phase 8 trust/notification: 9/9 PASS.
- Phase 8 verified missions: 31/31 PASS.
- Phase 8 earnings dashboard: 13/13 PASS.
- Phase 8 wallet history: 20/20 PASS.
- Phase 8 cross-domain settlement: 8/8 PASS.
- Phase 8 rewards release gate: 15/15 PASS.

Runtime in this workspace is Node 22.16.0, while the project requires Node 24.15.x. Dependencies are not installed; no full TypeScript, lint, dependency-backed build, browser/device or live database acceptance is claimed.

## Remaining acceptance blockers

- Apply/rehearse the RUN594 and RUN596 migrations only against a positively identified GreenHaven Testnet project, after schema/catalog and migration-history reconciliation. No connected project was modified.
- Add PostgreSQL integration tests for cursor ordering, concurrent inserts/updates, actor changes, and bilateral block/visibility filtering.
- Complete a durable transactional notification outbox and worker; RUN595 currently provides retry visibility but notification creation remains a separate operation from signal persistence.
- Complete recommendation quality/fairness evaluation, unified relationship graph semantics, and cross-surface discovery beyond the current search sources.
- Complete two-account/device privacy, accessibility, latency, abuse-resistance, browser and mobile acceptance.
- Complete authorized Testnet payment, reward, membership, A2U and settlement receipt/recovery verification. No Mainnet changes or financial execution are authorized by this source candidate.

**Release status: NOT production approved.** No Git push, Vercel deployment, remote migration, wallet mutation, payment, payout, reward issuance or Mainnet operation occurred.
