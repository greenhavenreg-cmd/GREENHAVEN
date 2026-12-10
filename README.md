# GreenHaven / GH-CONNECT

**Current source version:** `0.338.269`  
**Working candidate:** RUN661 — comprehensive audit follow-up, stale-hold RPC boundary validation and migration inventory reconciliation  
**Accepted user baseline:** RUN547 (`0.338.200`)
production status: **NOT APPROVED**

RUN661 is the latest source-only audit follow-up on RUN660/RUN659/RUN657 (`0.338.269`). It hardens the privileged stale-hold maintenance RPC boundary with runtime JSON validation, bounded identifiers, exact safe-integer atomic amounts and response-size limits. It also regenerates the source migration manifests from the canonical 274-file migration directory after the project-truth gate detected drift. RUN660 transfer error normalization and explicit Marketplace RPC revocations remain inherited. RUN657 fail-closed Testnet payout controls and RUN656 Discovery/Connect/Match integrity remain unchanged. See `docs/RUN661-COMPREHENSIVE-AUDIT-FOLLOW-UP-2026-12-09.md` and `docs/RUN660-COMPREHENSIVE-PROJECT-AUDIT-2026-12-09.md`. RUN661 is not production-certified; RUN547 remains the accepted baseline.

The accepted-offer checkout reads the approved amount from a locked offer row, verifies the listing or SKU price snapshot, reserves inventory through the existing stock lifecycle and creates the canonical order. It does not accept a client discount. GHC and PI remain separate, each order keeps its existing payment flow, and the recovery group does not authorize a pooled payment. Return approval does not issue a refund.

RUN651 inherits RUN650 marketplace negotiation, accepted-offer checkout, seller storefronts, buyer-protection cases and payment-to-ledger reconciliation. RUN650 inherits RUN649 verified-purchase reviews and seller responses, RUN648 buyer-to-seller follows and listing Q&A, and RUN647 account-scoped economic statements and seller proceeds/payout traceability. Existing commission, listing fee, GHC/PI payment verification, seller proceeds, refund, dispute and payout safeguards are preserved.

## Migration and release status

The initial RUN657 validation snapshot held seven migrations. A subsequent Testnet-only follow-up applied `supabase/migrations/20261207110000_run641_messaging_scheduler_expiry.sql`, recorded remotely as `20261208051559_run641_messaging_scheduler_expiry`; six migrations remain held: RUN644, RUN648, RUN649, RUN650, RUN655 and RUN656. RUN656 depends on the RUN598/RUN655 outbox schema. The dated application record and follow-up are documented in `docs/testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md`. RUN655/RUN656 still require PostgreSQL integration and concurrency acceptance.

RUN547 remains the accepted baseline. RUN660 is not production-certified. No GitHub push or Vercel deployment was performed in this audit. The RUN660 inherited prebuild had 616 checks; RUN661 adds two stale-hold contract checks for 618 total. The project-truth inventory drift was corrected from canonical SQL sources. The full static verification run reached RUN652 before the execution window expired; the remaining RUN653–RUN661 gates were run separately and passed. Node 24.15.x typecheck, lint and production build remain unverified in this environment. A captured 2026-12-08 `npm audit` artifact reports 23 findings (2 critical, 14 high, 6 moderate, 1 low); a fresh audit and compatible dependency remediation remain release blockers. Node 24.15.x typecheck, lint and production build, live PostgreSQL acceptance/concurrency, and browser/mobile/Pi Browser E2E remain outstanding.

## Source validation

- RUN651 cross-service integration: 20/20; runtime: 52/52.
- RUN650 marketplace negotiation/protection checks: 67/67.
- RUN649 reviews: 38/38; RUN648 relationships/Q&A: 39/39; RUN647 economic operations: 22/22.
- Marketplace regression contracts: RUN410 10/10, RUN411 12/12, Phase 7 15/15, Phase 9 20/20, Phase 9.2 9/9, Phase 9.3 26/26, Phase 9.4 28/28, Phase 20 11/11, Phase 21 9/9, Phase 22 atomic-transition gate PASS.
- Independent marketplace/community audit: 42/42; release hygiene: 17/17; project truth: 11/11.
- RUN656 discovery/relationship checks: 36/36 plus runtime PASS; RUN657 payout execution checks: 7/7 plus runtime PASS; RUN660 project hardening: 18/18 plus transfer error normalization runtime PASS; RUN661 stale-hold boundary: 10/10 plus runtime PASS; SECURITY DEFINER source ACL audit: 609 declarations pass.
- Existing focused regression checks passed: RUN547 52/52; RUN548 8/8; RUN589 22/22; RUN575 24/24; RUN284 10/10; RUN648 39/39; RUN649 38/38; RUN651 20/20; RUN653 16/16; RUN654 30/30; RUN655 48/48.
- TypeScript transpile diagnostics passed for 21 modified TS/TSX files. A full `tsc` attempt could not be certified because project dependencies/framework type packages are not installed; lint and Next.js production build were not run.
- PostgreSQL transaction acceptance and pgbench block/accept concurrency scripts are supplied but not executed because PostgreSQL/psql/pgbench are unavailable.
- Migration inventory: 274 canonical migration files synchronized (125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 146 REVIEW_REQUIRED). This is source inventory only, not proof of database application.

---

## Mainnet candidate note (2026-12-10)

This tree is also packaged as a **Mainnet candidate**. Root `.env.example` remains Testnet-fenced (RUN449). Mainnet network identity lives in `config/mainnet.env.example` with all money-moving flags fail-closed. See `MAINNET-CANDIDATE-README.md`. Production domain: `https://greenhaven-chi.vercel.app`.

