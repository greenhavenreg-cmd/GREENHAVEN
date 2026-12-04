# Current build context — RUN604 Phase 10 review candidate (2026-12-03)

CURRENT BUILD CONTEXT: this RUN604 record supersedes historical prompts and worklogs for present review-candidate status; prior artifacts remain lineage evidence only.

- Current source version:** `0.338.236`
- Current review candidate: RUN604 (`0.338.236`), derived from RUN603 (`0.338.235`). Historical migration closeout lineage includes RUN557 and `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md`; these are compatibility records, not the current candidate.
- Accepted baseline remains RUN547 (`0.338.200`); the accepted archive remains RUN547. RUN591 and RUN592 are review-only, not production-certified or user-approved as replacements. Historical architecture authority RUN584 remains a review candidate, not the current candidate. Legacy release metadata references RUN447, RUN443 and the migration closeout lineage; these are historical compatibility anchors only.
- Phase 2 Home/Feed implementation closeout remains documented in RUN588.
- Phase 3 identity, onboarding, profile, account isolation and settings has implementation closeout evidence in `docs/phase3/RUN589-PHASE3-IDENTITY-ACCOUNT-ISOLATION-CLOSEOUT.md`.
- RUN589 hardens wallet reads against account-switch leakage; RUN590 adds reconciliation gating and removes local cached GHC balance fallbacks from the mounted wallet.
- RUN590 closes Phase 4 implementation sequencing: wallet GHC values are server-only, the wallet provider rejects unreconciled snapshots, and the zero-balance state requires server confirmation. See `docs/phase4/RUN590-PHASE4-FINANCIAL-CLOSEOUT.md`.
- Phase 5 source implementation is closed for programme sequencing in `docs/phase5/RUN591-PHASE5-CLOSEOUT.md`; refund execution/reconciliation, dispute adjudication, reviews, provider payout execution and full quote/booking integrations remain explicit acceptance gaps.
- Phase 6 source-level implementation sequencing is closed in `docs/phase6/RUN592-PHASE6-MESSAGING-COMMUNICATION-CLOSEOUT.md`. Live TURN, remote push activation, media scanning/retention, two-device and production database acceptance remain open.
- Phase 7 discovery/matching/search work has progressed through RUN599; the latest search/matching contracts include actor-scoped keyset cursors, server-side mute privacy, transactional notification outbox delivery and stale-state suppression. Remaining ranking-quality and cross-surface acceptance is documented in the run-specific records.
- RUN592 focused audit: `npm run audit:run592`; 21-point Phase 6/7 source gate and 12 runtime signaling-policy tests are registered in `verify:static` and `prebuild:checks`.
- Historical Phase 1/2 release gates remain open pending the full supported-runtime acceptance sequence. Production acceptance remains open: supported Node 24 build, dependency-backed typecheck/lint, browser/device and real two-account E2E, accessibility, measured performance, database migration reconciliation and provider/Testnet operational acceptance.
- Phase 9 source work advanced through RUN601 with Treasury and creator-funding actor attribution hardened. Phase 10 is active in RUN604: the platform acceptance meta-gate now requires every Phase 10 source/runtime regression in both prebuild and static verification, including navigation/media tests previously absent from `verify:static`. Supabase migrations remain deferred until after Phase 10.
- No GitHub push, Vercel deployment, production database write, migration, secret rotation, provider mutation or scheduler activation has been performed.

RUN604 adds offline Phase 7 ranking evaluation primitives and a privacy-preserving cross-vertical ranking helper, plus Phase 8 service-by-service accountable-team/support-queue/readiness metadata. These additions do not claim live ranking quality, staffed support ownership or service activation. Provider refund design is now fixed: Pi uses a distinct Testnet A2U payment to the buyer and GHC uses a dedicated idempotent buyer-wallet ledger credit; neither is enabled until durable execution schema and provider verification are implemented. Human operator sessions require explicit role grants and recent step-up; the existing shared key remains a service principal. Moderation report create/resolve already appends lifecycle entries, but immutable database audit enforcement remains migration-dependent.

## Immediate next work

Continue Phase 10 platform-wide acceptance: supported Node 24.15.x dependency-backed CI, browser/device/Pi Browser accessibility and performance evidence, migration-history reconciliation without applying migrations, disposable PostgreSQL rehearsal after the user-authorized migration window, and Testnet/operator evidence. Phase 9 source gaps remain documented and must not be represented as closed. Keep all Supabase migrations unapplied until after Phase 10.

RUN604 (`0.338.236`) continues the full Phase 1–10 source audit. It blocks unverified refund outcome recording through the generic operator route and registers the Phase 26 operational execution regression in both static and prebuild gates. The trusted provider verification adapter remains an explicit open requirement.
