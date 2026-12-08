# GreenHaven / GH-CONNECT

**Current source version:** `0.338.269`  
**Working candidate:** RUN657 — Testnet payout fail-closed defaults and RUN656 Discovery/Connect/Match integrity  
**Accepted user baseline:** RUN547 (`0.338.200`)
production status: **NOT APPROVED**

RUN657 hardens Testnet payout request, execution and automatic execution controls so they fail closed unless explicitly approved. It preserves RUN656 pair-locked connection request/accept/block transitions, transactional and state-guarded connection notifications, durable pass suppression, privacy-gated Nearby ranking, Marketplace API-backed service discovery and blocked/muted filtering across Discovery. RUN657 is a source-only review candidate and is not production-certified. See `docs/UPGRADE-WORKLOG-0.338.269.md` and `docs/RUN657-VALIDATION-REPORT.md`. RUN547 remains the accepted baseline.

The accepted-offer checkout reads the approved amount from a locked offer row, verifies the listing or SKU price snapshot, reserves inventory through the existing stock lifecycle and creates the canonical order. It does not accept a client discount. GHC and PI remain separate, each order keeps its existing payment flow, and the recovery group does not authorize a pooled payment. Return approval does not issue a refund.

RUN651 inherits RUN650 marketplace negotiation, accepted-offer checkout, seller storefronts, buyer-protection cases and payment-to-ledger reconciliation. RUN650 inherits RUN649 verified-purchase reviews and seller responses, RUN648 buyer-to-seller follows and listing Q&A, and RUN647 account-scoped economic statements and seller proceeds/payout traceability. Existing commission, listing fee, GHC/PI payment verification, seller proceeds, refund, dispute and payout safeguards are preserved.

## Migration and release status

The initial RUN657 validation snapshot held seven migrations. A subsequent Testnet-only follow-up applied `supabase/migrations/20261207110000_run641_messaging_scheduler_expiry.sql`, recorded remotely as `20261208051559_run641_messaging_scheduler_expiry`; six migrations remain held: RUN644, RUN648, RUN649, RUN650, RUN655 and RUN656. RUN656 depends on the RUN598/RUN655 outbox schema. The dated application record and follow-up are documented in `docs/testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md`. RUN655/RUN656 still require PostgreSQL integration and concurrency acceptance.

RUN547 remains the accepted baseline. RUN656 is not production-certified. No GitHub push or Vercel deployment was performed as part of the Testnet follow-up. Full repository `verify:static` passed on the final RUN657 source: 8,883 PASS lines and zero FAIL lines. `prebuild -- --dry-run` discovered 613 checks; this is discovery only, not an executed build. Node 24.15.x dependency-backed typecheck and Next.js production build, remaining live PostgreSQL acceptance/concurrency, and browser/mobile/Pi Browser E2E remain outstanding. The validation environment had Node 22.16.x and no project `node_modules` installation.

## Source validation

- RUN651 cross-service integration: 20/20; runtime: 52/52.
- RUN650 marketplace negotiation/protection checks: 67/67.
- RUN649 reviews: 38/38; RUN648 relationships/Q&A: 39/39; RUN647 economic operations: 22/22.
- Marketplace regression contracts: RUN410 10/10, RUN411 12/12, Phase 7 15/15, Phase 9 20/20, Phase 9.2 9/9, Phase 9.3 26/26, Phase 9.4 28/28, Phase 20 11/11, Phase 21 9/9, Phase 22 atomic-transition gate PASS.
- Independent marketplace/community audit: 42/42; release hygiene: 17/17; project truth: 11/11.
- RUN656 Discovery/Connect/Match static checks: 35/35; RUN657 payout execution checks: 7/7 plus runtime PASS; discovery/relationship runtime tests passed.
- Existing focused regression checks passed: RUN547 52/52; RUN548 8/8; RUN589 22/22; RUN575 24/24; RUN284 10/10; RUN648 39/39; RUN649 38/38; RUN651 20/20; RUN653 16/16; RUN654 30/30; RUN655 48/48.
- TypeScript transpile diagnostics passed for 21 modified TS/TSX files. A full `tsc` attempt could not be certified because project dependencies/framework type packages are not installed; lint and Next.js production build were not run.
- PostgreSQL transaction acceptance and pgbench block/accept concurrency scripts are supplied but not executed because PostgreSQL/psql/pgbench are unavailable.
- Migration inventory: 274 canonical migration files synchronized (125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 146 REVIEW_REQUIRED). This is source inventory only, not proof of database application.
