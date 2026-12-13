# SOURCE OF TRUTH — RUN734 Vercel prebuild repair candidate (2026-12-13)

**Current source version:** `0.338.285`
**Current review candidate:** RUN734 (`gh-connect@0.338.285`), derived from RUN733R1 and RUN733 wallet A2U/readability repair.
**Accepted user baseline:** RUN547 (`0.338.200`).

RUN734 corrects the RUN578 Phase 1 foundation source-of-truth contract: the active source-of-truth record now identifies the current candidate/version and preserves RUN547 as the accepted baseline. This is a documentation/release-evidence correction only; it does not weaken the RUN578 checker or change runtime behavior. RUN733R1 release-parity corrections are retained. The candidate is not accepted or production-certified. Full 663-check prebuild, typecheck, lint, production build, branch reconciliation and Testnet A2U acceptance remain required. No migrations, database mutations, financial operations, Mainnet activation, deployment or Pi Mainnet Portal exposure are authorized by this candidate.

## RUN700 inherited release history


RUN700 (`gh-connect@0.338.283`) carries forward RUN695 Plan 2 patch integration, RUN698 Plan 5 verification controls and RUN699 Plan 6 gated packaging; it now defines the current six-plan register and captures fresh read-only environment/database evidence. See `docs/releases/RUN697-PLANS1-4-RECONCILIATION-2026-12-12.md` for confirmed blockers and scope. Vercel rejected the five-minute Preview Schedule because the observed plan-level jitter window is 15 minutes, and prior GitHub Actions runs showed missing scheduler secrets. The worker therefore uses Supabase Cron (`pg_cron`) with `pg_net` at the same five-minute cadence, calling `GET /api/internal/matching/outbox-worker` on the verified Testnet Preview alias. The worker's timing-safe bearer `CRON_SECRET` validation remains authoritative; Vercel Preview protection is not disabled. Both the worker secret and Vercel automation-bypass secret are stored in Supabase Vault and read only by the cron command. The operational SQL is versioned in `supabase/ops/testnet_matching_outbox_cron.sql`. The worker is not registered in Vercel Cron or GitHub Actions.

The pre-existing daily Vercel Cron entry for `/api/economy/maintenance/release-stale-holds` is retained unchanged. Supabase Cron targets only the verified Testnet Preview alias and must be verified through `cron.job_run_details` plus `net._http_response` success status. It must never be pointed at Production.

The authoritative connected GitHub repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`. RUN700 is a local source review candidate; Plan 6 packaging is implemented but the final archive is blocked until Plans 1–5 close. It is not pushed, merged, or production-certified. The Plans 1–4 live reconciliation (inherited from RUN697) is in `docs/releases/RUN697-PLANS1-4-RECONCILIATION-2026-12-12.md`. No Supabase migration, environment mutation, financial operation, deployment, merge, or promotion was performed. The base commit passed full Node 24.15.0 CI; the modified RUN700 candidate still requires its own full CI, including the Plan 6 packaging changes. Mainnet Production deployment, Testnet preview branch alignment, Mainnet media/wallet-authorization prerequisites, migration mapping, PostgreSQL 17 integration/concurrency, and browser/mobile/Pi Browser acceptance remain outstanding. Production approval remains **NOT APPROVED**.

The current six-plan status is documented in `docs/releases/RUN700-PLANS1-6-CONTINUATION-2026-12-12.md`; the packaging implementation remains documented in `docs/releases/RUN699-PLAN6-RELEASE-PACKAGING-2026-12-12.md`. Plan 5 remains open in `docs/releases/RUN698-PLAN5-FULL-VERIFICATION-2026-12-12.md`.

This document's earlier entries are retained below as historical release lineage and are superseded wherever their candidate/version/status statements conflict with RUN699.


# SOURCE OF TRUTH — RUN656 review candidate (2026-12-08)

**Current source version:** `0.338.268`


RUN547 (`0.338.200`) remains the user's accepted baseline. RUN656 (`gh-connect@0.338.268`) is the latest source-only working candidate, derived from RUN655 (`0.338.267`); it is not accepted or production-certified.

RUN646 adds an authenticated read-only economic overview across referral status, registration-bonus status, PI earnings and payout readiness, with partial-source failure reporting and strict GHC/PI separation. It inherits RUN645 serialized, immutable referral attribution with exact retry semantics and blocked/reversed reward visibility, and preserves server-authoritative registration, curation, marketplace fee and wallet safeguards. It inherits RUN644 Community governance and social integrity. Its migration `20261207140000_run645_referral_attribution_concurrency.sql` is REVIEW_REQUIRED and unapplied; RUN644 migration `20261207130000_run644_community_governance_lifecycle.sql` remains REVIEW_REQUIRED and unapplied. RUN643 RSVP support and RUN642 social integrity work are inherited. See `docs/UPGRADE-WORKLOG-0.338.258.md`.

RUN642 implements Community membership-enrichment fail-closed behavior, durable and bounded follow reads, strict target validation for mute/restrict, durable restrict rate limiting, awaited/observable follow notification persistence, and server-only block/restrict list RPCs. Its migration `20261207120000_run642_social_privacy_list_rpcs.sql` is REVIEW_REQUIRED and unapplied. See `docs/RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md`.

RUN641 implements the source-side scheduled-message queue, authenticated schedule/list/cancel routes, lease-fenced worker using canonical message delivery, conversation expiry policy and redaction worker, plus composer and conversation-details UI wiring. Its migration `20261207110000_run641_messaging_scheduler_expiry.sql` remains unapplied pending review and rehearsal. Feature flags remain off until migration history is reconciled, disposable PostgreSQL acceptance passes and a trusted scheduler is configured. Database redaction does not delete object-storage media bytes.

Group voice/video calls remain unavailable: existing call routes enforce exactly two active participants and require a separately provisioned SFU for multiparty media. End-to-end encryption is not active; current message bodies and voice media are server-readable. The protocol/key-management target is specified in `docs/RUN641-ENCRYPTION-AND-GROUP-CALL-ARCHITECTURE.md`.

No Supabase migration was applied, no GitHub push or Vercel deployment occurred, and no real multi-account/browser/device E2E was executed. Node 24.15.x production build/typecheck remains outstanding.

Historical release notes and legacy documents remain lineage evidence only; this current source-of-truth document supersedes conflicting historical status statements.

RUN547 (`0.338.200`), explicitly accepted, remains the user's accepted baseline and accepted user-designated source of truth. RUN554 is historical profile production-readiness work and remains a review candidate, not an accepted baseline.
RUN547 remains the accepted user-designated source of truth.

Historical RUN565 notification hardening remains part of the inherited regression baseline.
RUN547 remains the accepted baseline.
RUN646's implementation worklog is `docs/UPGRADE-WORKLOG-0.338.258.md`.
RUN643's implementation worklog is `docs/UPGRADE-WORKLOG-0.338.255.md`.
Production release status: NOT APPROVED.
Production remains NOT APPROVED. Testnet and Mainnet migration histories must be reconciled independently before applying any migration.

Explicit operator approval is required before any production or Mainnet mutation. No production database, balances, payments, orders, entitlements or migrations were changed by this source-only work.
The current source designation does not imply a remote push, deployment, or database application.

## Latest working candidate — RUN649 (`0.338.261`)

RUN649 inherits RUN648 buyer-to-seller follows and listing Q&A, RUN647 economic statements and seller proceeds traceability, and RUN646 referral/reward visibility. It adds durable verified-purchase reviews, one-time seller responses and database-backed seller rating summaries. The RUN649 migration is REVIEW_REQUIRED and unapplied. See `docs/UPGRADE-WORKLOG-0.338.261.md`. It is a source-level candidate; it has not been production-certified.


## Latest working candidate — RUN649 (`0.338.261`)

RUN648 (inherited by RUN649) adds durable buyer-to-seller storefront follows, account-scoped follow status and following lists, seller follower counts, idempotent follow/unfollow operations, and durable listing Q&A with buyer questions and seller-only immutable answers. Migration `20261207170000_run648_marketplace_seller_relationships.sql` remains REVIEW_REQUIRED and unapplied.


## RUN649 marketplace trust extension
RUN649 adds durable verified-purchase reviews and one-time seller responses. Review creation checks canonical order ownership, completed status and verified payment in the database; reads return bounded seller summaries. Migration `20261207180000_run649_verified_marketplace_reviews.sql` is REVIEW_REQUIRED and unapplied.


## Latest working candidate — RUN650 (`0.338.262`)

RUN650 adds negotiated buyer offers and atomic accepted-offer checkout, seller storefront profiles, buyer-protection return cases, same-currency multi-order recovery envelopes, and read-only per-order payment-to-ledger reconciliation across GHC transactions and PI payment intents. The accepted offer price is read from a locked database row and cannot be overridden by the client. Return approval does not itself issue a refund; each order retains its existing payment and inventory controls. Migration `20261207190000_run650_marketplace_offers_returns_storefront.sql` is REVIEW_REQUIRED and unapplied. See `docs/UPGRADE-WORKLOG-0.338.262.md`.


## Previous working candidate — RUN653 (`0.338.265`)

RUN652 adds server-side idempotent notification bridges across marketplace offer creation and transitions, standard and negotiated order creation, buyer-protection case opening/resolution, and connection request/acceptance. Recipients are derived from authenticated identity and canonical RPC rows; notification failure is reported separately and never claims to reverse a committed transaction. No database migration was added or applied. See `docs/UPGRADE-WORKLOG-0.338.264.md`. RUN652 remains source-only; full Node 24.15.x build/typecheck, live database and browser acceptance are outstanding.

## Previous working candidate — RUN651 (`0.338.263`)

RUN651 adds a shared cross-service workflow contract across Community, GH Chat, Connections, Matches, Marketplace, Orders, Wallet, GHC, Pi Payments, Rewards and Membership. It validates module action allowlists, workflow references, stable correlation IDs, strict decimal strings, same-asset financial grouping, bounded retries and server-confirmed synchronization states. The marketplace checkout-recovery API now uses the shared asset/reference/idempotency validators while database ownership and currency checks remain authoritative. No migration was added or applied. See `docs/UPGRADE-WORKLOG-0.338.263.md`. RUN651 is a source-only candidate; Node 24.15.x typecheck/build, live database and browser acceptance remain outstanding.


## Previous working candidate — RUN654 (`0.338.266`)

RUN653 extends server-confirmed notification events into community and group-conversation invitations, community-chat owner reviews, GHC reward claims, membership activation and verified membership renewal. GH Chat, GHC transfer and Pi completion paths retain their existing server-authoritative notification bridges. Notification replay is deduplicated by canonical domain references; this is not a general transactional outbox or background retry worker. See `docs/UPGRADE-WORKLOG-0.338.266.md`. RUN547 remains the accepted baseline; RUN653 is source-only and not production-certified.


## Previous working candidate — RUN655 (`0.338.267`)

RUN655 adds same-transaction database trigger producers for the 13 social/domain outbox events across Community, GH Chat, GHC transfers, rewards, membership and Pi payment intents. It adds disposable PostgreSQL acceptance plus concurrent duplicate-enqueue and worker-claim harnesses. The migration is REVIEW_REQUIRED and unapplied; real PostgreSQL concurrency and recovery tests have not yet been run in this session. RUN547 remains the accepted baseline. See `docs/UPGRADE-WORKLOG-0.338.267.md` and `docs/RUN655-OUTBOX-TEST-PLAN.md`.


## Latest working candidate — RUN656 (`0.338.268`)

RUN656 extends Discovery, Connect and Match integrity: pair-locked connection request/accept/block transitions, transactional connection notification events, idempotent request actions, fail-closed location discovery with a persisted opt-in setting, opt-in age ranking, pending/match/pass recommendation suppression, canonical Marketplace API service listings in Discovery and Universal Search, blocked/muted suppression across multi-object results and removal of the legacy person-as-community placeholder. The migration is REVIEW_REQUIRED and unapplied. PostgreSQL acceptance/concurrency, full typecheck, lint and production build remain outstanding. RUN547 remains the accepted baseline. See `docs/UPGRADE-WORKLOG-0.338.268.md` and `docs/RUN656-VALIDATION-REPORT.md`.


## RUN661 source follow-up

RUN661 hardens the privileged stale-hold maintenance route against malformed RPC payloads and unsafe atomic amount coercion, and restores generated migration inventory synchronization from the canonical source files. No database mutation or migration application was performed. Testnet payout requests, execution and automatic execution remain disabled.


RUN700 defines the current six-plan sequence in `config/release-plan-definitions.json`. Plan 2 (existing patch integration) is integrated into the local candidate through RUN695's four-flag Testnet A2U gate and route-level Mainnet RPC-isolation regression. Plan 1 (project truth and release control), Plan 3 (environment and financial isolation), Plan 4 (migration/database compatibility), and Plan 5 (full verification) remain open. Plan 6 packaging remains blocked. Fresh read-only live evidence is recorded in `docs/releases/RUN700-PLANS1-6-CONTINUATION-2026-12-12.md`.
