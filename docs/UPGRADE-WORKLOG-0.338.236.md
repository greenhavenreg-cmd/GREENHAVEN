# RUN604 worklog — 0.338.236

Steps recorded for this release candidate (source-level work only):

1. Derived from RUN603 (`0.338.235`).
2. Added cross-vertical discovery ranking that reuses the existing visibility, block, mute, suspension, deleted-content, location and verified-only filters, with bounded per-kind (round-robin) exposure.
3. Added precision@k, recall@k, NDCG@k and vertical exposure-gap evaluation primitives that use no protected or sensitive user attributes.
4. Added canonical per-service readiness/ownership metadata without changing `ACTIVE`, `BETA`, `COMING_SOON` or `UNAVAILABLE` states.
5. Added the executable RUN604 Phase 7/8 regression test and registered it in `verify:static` and the prebuild checks.
6. Chose provider refund architecture: PI uses a separately verified Testnet A2U payment to the buyer; GHC uses a dedicated idempotent GHC wallet ledger credit. The existing seller-net adjustment is not proof of a buyer refund. Neither path is activated until the durable execution schema and provider-specific tests exist.
7. Identified migration-dependent Phase 9 gaps: human operator role/approval registry, operator action audit journal and immutable moderation log trigger. Existing community report create/resolve RPCs already append lifecycle entries.
8. Preserved the migration hold: no migrations applied or rehearsed, no external provider calls, no wallet/ledger mutation, no GitHub push, no Vercel deployment.
9. Recorded the verification boundary: this is source-only verification scope. The sandbox runs Node 22.x with no installed project dependencies, so the supported Node 24.15.0 typecheck, lint and Next.js build were not run.
10. Audit remediation (post-RUN604 review): release gates that hard-coded the earlier package version `0.338.224` (RUN556–RUN566, RUN571) now accept the current `0.338.x` package version, and the RUN434 outbox gate now recognises the RUN598 canonical outbox migration instead of rejecting it.
11. Audit remediation: this worklog now meets the Run #301 and Phase 1–12 request-boundary release-gate requirements (numbered steps, source-only scope statement, required Node runtime).
12. Audit remediation: `rankCrossVertical` and the mounted Universal Search adapter now share one `interleaveByRelevance` helper. It visits verticals by the relevance of their next candidate (previously a fixed alphabetical/caller order that could rank a weaker hit above a stronger one), keeps per-vertical exposure bounds, and skips duplicates without ending the walk early (the adapter previously stopped when a duplicate was the only remaining candidate).
13. Audit remediation: NDCG@k now derives the ideal DCG from the true relevant count so missing relevant results lower the score; `verticalExposureGap` accepts `expectedVerticals` so a vertical with matches but zero exposure is counted; metrics honour the declared `rank` order. The RUN604 test now asserts ordering, bounding, dedupe, determinism and metric correctness instead of only matching source text.
14. Audit remediation: 11 gate scripts that were authored but not wired into any chain (including RUN597 search/mute privacy, RUN598 matching outbox, mutating rate limits, community idempotency, system-status operator-only, payment retry and the RUN521-524 payment tests) are now part of `verify:static` and `prebuild:checks`; one duplicated command was removed from `verify:static`.

15. Audit remediation: wired `check-database-rls-coverage.mjs` into both `verify:static` and `prebuild:checks`. The checker had existed and passed independently but was not part of either release gate, so future table/RLS omissions could escape the standard static and prebuild chains. The checker remains deliberately source-only and does not claim to verify deployed database policies or grants.


## RUN625 — Messaging inbox refresh contract repair (2026-12-04)

16. Used the user-designated RUN624 archive as the sole source baseline; retained package version `0.338.236`.
17. Added a typed `refreshConversations` callback to `GHCMessagingContext` and its provider value. The callback calls the authenticated, no-store `apiListConversations(100)` helper, validates HTTP/application success and the response array, filters malformed rows, then updates canonical conversation state. Failed or malformed refreshes retain the last known inbox.
18. Replaced the Messages screen's undeclared `messaging.refreshConversations` and `ghc.loadConversations` assumptions with the single typed refresh contract for reconnect reconciliation, section refresh, group creation and pull-to-refresh.
19. Corrected the affected effect dependency list and removed unused `useMemo` dependencies in global search.
20. Updated RUN496's source assertion to accept the already-implemented stable `retryMessageId` argument on voice-note media sends; the implementation's idempotency behavior was preserved.
21. Added `scripts/check-run625-messaging-inbox-refresh-contract.mjs` (11 assertions) to both `prebuild:checks` and `verify:static`. Updated documentation hygiene to classify dated 4 December 2026 engineering records as current, and synchronized `docs/SOURCE_OF_TRUTH.md` and `docs/INDEX.md`.
22. Focused checks passed: RUN545 37/37; RUN621 9/9; RUN623 11/11; RUN624 11/11; RUN496 4/4; RUN625 11/11. The first full static run uncovered the stale RUN496 assertion and four unclassified 4 December docs; both causes have been corrected before the second run.
23. Environment limitation: the available runtime is Node 22.16.0, below the repository's required Node `^24.15.0`. `npm ci --legacy-peer-deps --ignore-scripts` did not complete in the available execution window, so TypeScript, ESLint and Next.js build could not be run. The user's Vercel/Node 24.15 environment must confirm the final production build.
24. No external mutations: no GitHub push, Vercel deployment, Supabase migration, provider call or live financial operation. Pi-funded GHC acquisition and paid business checkout remain gated.

25. Updated stale architecture/release assertions that still treated RUN547 as the current user-designated baseline. RUN578, RUN584, Run #301, Phase 12, Phase 1–12 consolidation, RUN554, RUN559, RUN560, RUN561, RUN563, RUN564, RUN565 and RUN566 now validate the explicit RUN624 baseline / RUN625 review-candidate boundary rather than a superseded archive.
26. Updated RUN622's reconnect assertion to follow the typed `refreshConversations` provider contract. This preserves the original reconnect requirement while checking the actual new API seam.
27. Static verification was executed in ordered segments because the full chain exceeded the sandbox command time limit. The RUN566-to-RUN622 segment initially exposed only the stale RUN622 assertion; after correction, RUN622 passed 12/12 and the remaining tail RUN623–RUN625 passed. Across the ordered segments, all 626 static commands passed. RUN566 114/114, RUN559 80/80, RUN560 120/120, RUN578 20/20, RUN584 21/21, Run #301 20/20, Phase 12 28/28 and Phase 1–12 consolidation 24/24 were also individually verified.
