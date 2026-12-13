# RUN597 — Search mute privacy enforcement

**Candidate:** 0.338.229, based on RUN596.  
**Disposition:** source candidate; migration review required; no database mutation performed.

## Change

The RUN596 keyset search RPCs already enforced visibility and bilateral blocks. Inspection found that their SQL did not also apply the actor's `gh_user_mutes` preference. The UI filtered some people locally, but server-authoritative posts/videos/creators did not consistently apply that preference. This left search behavior inconsistent across categories and could expose muted authors in results.

RUN597 adds an append-only migration replacing the three v2 RPC definitions and excludes rows where `gh_user_mutes.muter_id` is the authenticated actor and `muted_id` is the searched profile/author. Existing keyset ordering, public/follower visibility, bilateral blocks and service-role-only grants are retained.

## Verification

- RUN597 focused source checks: 7/7 passed.
- RUN596 search keyset checks: 12/12 passed.
- Phase 7/8 harmonization: 8/8 passed.
- Phase 7 governance, runtime, social, identity, commerce, Pi identity/withdrawal and treasury source gates passed (10/10, 25/25, 24/24, 13/13, 15/15, 10/10, 16/16, 11/11).
- Phase 8 profile/matching, rewards entry/history/release, trust, missions, earnings, wallet history and cross-domain settlement source gates passed (14/14, 18/18, 20/20, 15/15, 9/9, 31/31, 13/13, 20/20, 8/8).

These are source assertions, not a live PostgreSQL concurrency test, browser/device acceptance or financial Testnet receipt.

## Release blockers remain

- Apply/rehearse RUN594, RUN596 and RUN597 only after the target Supabase project is positively identified as Testnet and its migration history/catalog are reconciled. No migration was applied.
- Run clean dependency installation, typecheck, lint, complete prebuild and production build using Node 24.15.x.
- Run two-account privacy, block/mute, account-switch, pagination-under-concurrent-write and accessibility/performance tests.
- Complete live Testnet marketplace, membership, rewards, wallet, payout, refund, settlement and provider-receipt recovery tests.
- Complete recommendation quality/fairness and unified relationship-graph acceptance. These remain open Phase 7 workstreams; this migration does not claim to finish them.

No Git push, deployment, wallet mutation, payment, payout, refund or Mainnet change was performed.
