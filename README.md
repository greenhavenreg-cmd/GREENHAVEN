# GreenHaven / GH-CONNECT

**Current source version:** `0.338.285`
**Working candidate:** Holistic dual-environment project bundle — Testnet RUN744 / Mainnet RUN743 migration source reconciliation
**Status:** Consolidated source candidate — static migration integrity checks pass; full Node 24.15.0 build, dependency-backed checks and live acceptance remain outstanding; Mainnet promotion NOT APPROVED

This holistic bundle combines the current application project with complete, separately reconciled Testnet and Mainnet migration source tracks. The existing Supabase deployment layout, application code, release controls and environment separation are preserved. The archive also includes exact environment manifests, SHA-256 inventories, migration reconciliation policies and a current source reconciliation report. See `HOLISTIC-PROJECT-BUNDLE-README.md` and `DUAL-ENVIRONMENT-RECONCILIATION-REPORT.md`.



**Branch reconciliation update (2026-12-18):** The current GitHub `main` head is blocked by unresolved merge markers, while `main` and `testnet` have diverged by hundreds of commits. This archive is a clean dual-environment source candidate, not a blind merge of branch histories. The branch-by-branch disposition, current Vercel state, added conflict-marker guard, corrected RUN700 migration projection and remaining acceptance requirements are recorded in `docs/BRANCH-RECONCILIATION-2026-12-18.md`. The exact archive still requires dependency-backed Node.js 24.15.0 verification and Testnet acceptance; Mainnet remains NOT APPROVED.

The dated live-history snapshot (2026-12-16) records 279 Testnet history rows and 137 Mainnet history rows. The source inventory contains 288 Testnet migrations and 287 Mainnet candidate migrations (276 byte-identical shared files, 12 Testnet-only files and 11 Mainnet-only files). Ten Mainnet migrations have exact source mappings; 127 Mainnet history rows remain unmatched, including the source-missing RUN679 record. RUN684 remains held for disposable PostgreSQL 17 rehearsal and explicit owner approval. No `db push`, migration repair, migration application, GitHub push or Vercel deployment was performed during this consolidation. Static checks for migration inventory, project truth, Mainnet boundaries and the Mainnet migration release gate pass. Full Node 24.15.0 typecheck/lint/build, disposable PostgreSQL 17 rehearsal, fresh live-history reconciliation and device/Pi Browser acceptance remain outstanding.

**Accepted user baseline:** RUN547 (`0.338.200`)
production status: **NOT APPROVED**

RUN676 reconciles the RUN675 Premium System V3 source archive with the newer Mainnet authentication-control-plane work already recorded on GitHub and applied to Mainnet Supabase. The canonical source inventory now contains 276 migrations, including `20261211030857_gh_auth_control_plane_durable.sql` and `20261211164113_gh_auth_control_plane_schema_alignment.sql`. Those two migrations are already recorded on Mainnet; they are included for source completeness and must not be replayed. RUN677 is the latest user-facing experience layer, adding 30 presentation refinements on top of RUN675. The package version remains `0.338.269` because existing release contracts pin it. This is a source-reconciled candidate, not a production certification; RUN547 remains the accepted user baseline until explicitly superseded.

RUN677 adds 30 user-facing visual refinements across feed, discovery, profiles, messaging, communities, marketplace, wallet, rewards, membership, onboarding, cards, typography, navigation, responsive spacing and accessibility. It is a presentation-only layer and does not alter authentication, database, wallet, payment, rewards or settlement behaviour. See `docs/releases/RUN677-USER-EXPERIENCE-ELITE-UPGRADE-2026-12-11.md`. RUN677 is a local source candidate; GitHub `main` and Vercel Production have not been updated.

The accepted-offer checkout reads the approved amount from a locked offer row, verifies the listing or SKU price snapshot, reserves inventory through the existing stock lifecycle and creates the canonical order. It does not accept a client discount. GHC and PI remain separate, each order keeps its existing payment flow, and the recovery group does not authorize a pooled payment. Return approval does not issue a refund.

RUN651 inherits RUN650 marketplace negotiation, accepted-offer checkout, seller storefronts, buyer-protection cases and payment-to-ledger reconciliation. RUN650 inherits RUN649 verified-purchase reviews and seller responses, RUN648 buyer-to-seller follows and listing Q&A, and RUN647 account-scoped economic statements and seller proceeds/payout traceability. Existing commission, listing fee, GHC/PI payment verification, seller proceeds, refund, dispute and payout safeguards are preserved.

## Migration and release status

The initial RUN657 validation snapshot held seven migrations. A subsequent Testnet-only follow-up applied `supabase/migrations/20261207110000_run641_messaging_scheduler_expiry.sql`, recorded remotely as `20261208051559_run641_messaging_scheduler_expiry`; six migrations remain held: RUN644, RUN648, RUN649, RUN650, RUN655 and RUN656. RUN656 depends on the RUN598/RUN655 outbox schema. The dated application record and follow-up are documented in `docs/testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md`. RUN655/RUN656 still require PostgreSQL integration and concurrency acceptance.

RUN547 remains the accepted baseline. RUN660 is not production-certified. No GitHub push or Vercel deployment was performed in this audit. The RUN660 inherited prebuild had 616 checks; RUN661 adds two stale-hold contract checks for 618 total. The project-truth inventory drift was corrected from canonical SQL sources. The full static verification run reached RUN652 before the execution window expired; the remaining RUN653–RUN661 gates were run separately and passed. Node 24.15.x typecheck, lint and production build remain unverified in this environment. A captured 2026-12-08 `npm audit` artifact reports 23 findings (2 critical, 14 high, 6 moderate, 1 low); a fresh audit and compatible dependency remediation remain release blockers. Node 24.15.x typecheck, lint and production build, live PostgreSQL acceptance/concurrency, and browser/mobile/Pi Browser E2E remain outstanding.

## Source validation

- RUN676 Mainnet source reconciliation: 276/276 migration manifest; Mainnet profile/overlay 11/11; project truth 11/11; Phase 4 authentication 17/17; RUN673 12/12; RUN674 14/14; RUN675 17/17; release hygiene 17/17; Pi-only route boundary 17/17 and policy 12/12. Full Node 24.15.x build/typecheck/lint and Production deployment remain unverified.
- RUN651 cross-service integration: 20/20; runtime: 52/52.
- RUN650 marketplace negotiation/protection checks: 67/67.
- RUN649 reviews: 38/38; RUN648 relationships/Q&A: 39/39; RUN647 economic operations: 22/22.
- Marketplace regression contracts: RUN410 10/10, RUN411 12/12, Phase 7 15/15, Phase 9 20/20, Phase 9.2 9/9, Phase 9.3 26/26, Phase 9.4 28/28, Phase 20 11/11, Phase 21 9/9, Phase 22 atomic-transition gate PASS.
- Independent marketplace/community audit: 42/42; release hygiene: 17/17; project truth: 11/11.
- RUN656 discovery/relationship checks: 36/36 plus runtime PASS; RUN657 payout execution checks: 7/7 plus runtime PASS; RUN660 project hardening: 18/18 plus transfer error normalization runtime PASS; RUN661 stale-hold boundary: 10/10 plus runtime PASS; SECURITY DEFINER source ACL audit: 609 declarations pass.
- Existing focused regression checks passed: RUN547 52/52; RUN548 8/8; RUN589 22/22; RUN575 24/24; RUN284 10/10; RUN648 39/39; RUN649 38/38; RUN651 20/20; RUN653 16/16; RUN654 30/30; RUN655 48/48.
- TypeScript transpile diagnostics passed for 21 modified TS/TSX files. A full `tsc` attempt could not be certified because project dependencies/framework type packages are not installed; lint and Next.js production build were not run.
- PostgreSQL transaction acceptance and pgbench block/accept concurrency scripts are supplied but not executed because PostgreSQL/psql/pgbench are unavailable.
- Migration inventory: 276 canonical migration files synchronized (125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 148 REVIEW_REQUIRED). This is source inventory only, not proof of database application.

---

## Mainnet candidate note (2026-12-10)

This tree is also packaged as a **Mainnet candidate**. Root `.env.example` remains Testnet-fenced (RUN449). Mainnet network identity lives in `config/mainnet.env.example` with all money-moving flags fail-closed. See `MAINNET-CANDIDATE-README.md`. Production domain: `https://greenhaven-mauve.vercel.app`. Mainnet currently records 126 migration-history rows and 104 public tables with RLS enabled; see `docs/releases/RUN676-MAINNET-SOURCE-RECONCILIATION-2026-12-11.md`.


## RUN688 Testnet economy policy

RUN688 preserves Pi as the only marketplace/external exchange rail, automatically reconciles the one-time 100 PI Testnet registration reward after successful server-verified Pi authentication, and explicitly permits GHC utility spending for Testnet membership upgrades only. GHC remains unavailable for marketplace payment, seller settlement, transfers, tips, or withdrawals. Pi A2U request/execution gates remain Testnet-only and require the configured Testnet executor credentials, explicit wallet authorization, withdrawal PIN proof, and durable payout ledger. Automatic payout execution remains disabled. See `config/testnet-payments.env.example` and `scripts/check-run688-testnet-pi-bonus-ghc-membership.mjs`.

## Unified Testnet-first / Mainnet-gated release policy

GreenHaven is maintained as one shared product release. Testnet is deployed first; Mainnet must use the exact same source commit and product version after Testnet acceptance and explicit human approval. Environment-specific network, credentials, databases and staged feature gates remain separate. See `config/release-parity.json`, `release/testnet/README.md`, `release/mainnet/README.md`, and `docs/RUN695-VERCEL-SCHEDULED-MATCHING-OUTBOX-2026-12-12.md`.

Latest source candidate: RUN700 (`0.338.283`) with RUN725 visual implementation changes. It inherits the RUN692 wallet-upgrades regression repair and uses Supabase Cron for the five-minute Matching outbox schedule while retaining timing-safe worker authorization, Preview protection and the existing daily financial Cron boundary. The RUN547 (`0.338.200`) user-accepted baseline remains unchanged; Mainnet promotion is NOT APPROVED.

Release verification evidence: `release/RUN690-VERIFICATION-REPORT.md`.


RUN701 adds the Pi Testnet GreenHaven Premium subscription integration for Service 631. See `RUN701-PI-PREMIUM-SUBSCRIPTION-IMPLEMENTATION-2026-12-12.md`.
