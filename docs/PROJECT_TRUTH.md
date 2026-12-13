# Current project truth — 0.338.283 RUN700 / RUN725 visual implementation (2026-12-13)

**Current package candidate:** `gh-connect@0.338.283`  
**Current source version:** `0.338.283`  
**Current working candidate:** RUN700 — six-plan implementation continuation (building on RUN699 Plan 6 and RUN698 Plan 5)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN646 adds serialized immutable referral attribution, exact retry semantics and blocked/reversed reward visibility; it preserves existing server-authoritative bonus, curation, listing-fee and marketplace commission boundaries. RUN644 Community governance is inherited. RUN643 adds server-confirmed three-state Community event RSVP; RUN642 hardens Community membership truth and cross-surface social relationship integrity. Its block/restrict list migration `20261207120000_run642_social_privacy_list_rpcs.sql` is REVIEW_REQUIRED and unapplied; no direct table privileges are widened. Follow reads now fail closed during store outages, use durable rate limits and bounded identifier projections; follow notification persistence is awaited and separately observable. Mute and restrict share strict target validation, restrict writes use durable fail-closed rate limits, and authenticated Community directory membership enrichment fails closed instead of presenting an unknown membership state as false.

RUN641's scheduled-message queue and disappearing-message lifecycle remain source-integrated but gated. Its migration `20261207110000_run641_messaging_scheduler_expiry.sql` is unapplied pending review and rehearsal. Scheduled delivery and expiry flags remain off until migration history is reconciled and a trusted worker scheduler is configured. Expiry redacts database content and attachment references only; storage object deletion is not implemented. Group calls remain unavailable without an SFU. End-to-end encryption and device key management are not active.

The canonical six-item primary navigation remains: Feed · Ecosystem · Marketplace · Community · Messages · Profile. RUN554 is historical profile-readiness work and remains a review candidate, not an accepted baseline.

RUN700 is the current source-only Testnet-first / Mainnet-gated candidate. Plan 2 patch integration is present in the candidate; Plans 1, 3, 4 and 5 remain open. It carries forward RUN698 Plan 5 full-verification controls and RUN699 Plan 6 gated packaging; it does not resolve the live configuration, database schema, migration mapping or deployment blockers described in the RUN697 Plans 1–4 report. RUN695 aligns PR #9's four-flag A2U gate with Testnet only, keeps Mainnet A2U/request/execution/approval flags explicitly off, and adds route-handler regressions proving forbidden Mainnet payout and wallet-authorization RPCs are not called. The canonical and release Mainnet environment templates are byte-identical. Vercel rejected the Matching transactional-outbox Preview Schedule because the observed jitter window is 15 minutes; the five-minute cadence is preserved with Supabase Cron (`pg_cron` + `pg_net`) using `supabase/ops/testnet_matching_outbox_cron.sql`. The cron job calls the canonical GET worker route using Vault-backed `CRON_SECRET` and Vercel automation-bypass credentials. Vercel Preview protection remains enabled; the pre-existing daily financial stale-hold Vercel Cron remains unchanged.

Vercel Preview schedules start inactive. The Matching schedule must remain inactive until the RUN598 outbox migration has been reviewed and safely applied to Testnet; activating it before the worker's required database objects exist would cause repeated worker failures. Once the migration and Preview deployment are verified, enable the `testnet` branch schedule and confirm an observed execution. No Supabase mutation, migration application, payout, wallet operation, or Mainnet promotion is included in RUN693. The base `testnet` commit `7b95924c14045b983a44a9295a8decb754d26061` passed GitHub CI on Node 24.15.0, including static verification, RLS coverage, security-definer ACL, typecheck, lint, safety scan and production build. This does not certify the modified RUN700 candidate. The inherited RUN697 Plans 1–4 report records the Mainnet Production Vercel deployment error, Testnet preview branch mismatch, missing Mainnet `gh-media` bucket and wallet-authorization objects, and incomplete migration mapping. PostgreSQL 17 integration/concurrency and browser/mobile/Pi Browser acceptance remain outstanding.

Historical RUN565 notification hardening remains part of the inherited regression baseline.

**Production release status:** NOT APPROVED. RUN700 is a local six-plan review candidate, not yet pushed or production-certified. RUN547 remains the accepted user-designated baseline.
A static source check does not establish deployed RLS state, live database behavior, runtime correctness or production readiness.

The supported runtime is Node `^24.15.0`; TypeScript, lint, and Next.js production build remain required release gates. The source migration inventory is not evidence of applied migrations.
**Current status:** **NOT APPROVED**.
**Authoritative user-supplied baseline:** RUN547 (`0.338.200`). RUN559 remains a historical review candidate and is not the accepted baseline.
RUN560 remains a historical review candidate and is not an accepted baseline.

## Latest working candidate — RUN649 (`0.338.261`)

RUN649 adds an account-scoped statement across GHC transactions, PI earnings, referral and curation rewards, seller proceeds and seller payouts; it also adds operator-only aggregate reporting and read-only reconciliation signals. It inherits RUN646 economic overview and referral attribution integrity. See `docs/UPGRADE-WORKLOG-0.338.261.md`. It is a source-level candidate; it has not been production-certified.


## Latest working candidate — RUN649 (`0.338.261`)

RUN648 (inherited) adds a durable buyer-to-seller storefront follow relationship, follower counts and listing Q&A. Its migration remains REVIEW_REQUIRED and unapplied. No marketplace payment or payout behavior was changed.


## RUN649 marketplace trust extension (`0.338.261`)
RUN649 adds a durable verified-purchase review path and seller response capability. Review eligibility is rechecked in SQL against canonical order ownership, completed status and payment verification. The new migration remains REVIEW_REQUIRED and unapplied; live database acceptance, typecheck/build and browser acceptance remain outstanding.


## Latest working candidate — RUN650 (`0.338.262`)

RUN650 adds durable offer negotiation and server-authoritative accepted-offer checkout, seller storefront profiles, buyer-protection cases, same-currency multi-order recovery groups, and read-only reconciliation against GHC transaction rows and PI payment intents. Migration `20261207190000_run650_marketplace_offers_returns_storefront.sql` is REVIEW_REQUIRED and unapplied. No live DB mutation, GitHub push or Vercel deployment occurred. Full Node 24.15.x typecheck/build and live database/browser acceptance remain outstanding.


## Previous working candidate — RUN651 (`0.338.263`)

RUN651 adds shared workflow-integrity contracts across the eleven active service modules: Community, GH Chat, Connections, Matches, Marketplace, Orders, Wallet, GHC, Pi Payments, Rewards and Membership. The contracts validate supported actions, bounded resource/correlation identifiers, stable-idempotency retry rules, server-confirmed synchronization state and strict GHC/PI asset separation. Checkout recovery now reuses the shared validation contract while database ownership/currency checks remain authoritative. No migration was added or applied. RUN651 is a source-only review candidate; full Node 24.15.x build/typecheck, live database and browser/device acceptance remain outstanding.


## Previous working candidate — RUN654 (`0.338.266`)

RUN653 extends server-confirmed notification attempts into community and group-conversation invitations, community chat review, GHC reward claims, membership activation and verified renewal. GH Chat messages, GHC transfers and Pi payment completion continue to use authoritative persisted transaction/event references. Already-active first-party membership retries can repair a missed notice without another charge. Replay dedupe is not a transactional outbox. See `docs/UPGRADE-WORKLOG-0.338.266.md`. Source-only candidate; no database migration or deployment.


## RUN655 — atomic domain outbox producers

RUN655 (`0.338.267`) adds trigger-based, same-transaction producer wiring for all 13 social/domain outbox event types. It also adds a disposable SQL acceptance script and an 8-client pgbench harness for concurrent duplicate enqueue and worker claims. These database tests are supplied but were not run in this source session because PostgreSQL/psql/pgbench are unavailable. The migration remains REVIEW_REQUIRED and unapplied; no Testnet mutation, GitHub push or Vercel deployment. RUN547 remains the accepted baseline.


## RUN656 — Discovery, Connect & Match integrity

RUN656 (`0.338.268`) adds pair-locked connection lifecycle/block RPCs, transactional connection request/accept notification events, API target sanitization and blocked-request filtering, recommendation suppression for pending/matched peers, fail-closed Nearby/location ranking with a persisted opt-in setting, age ranking only when explicitly enabled, canonical Marketplace API service listings in Discovery, blocked/muted suppression across people/events/activities/service sellers, and removal of fake person-shaped community discovery results. Migration `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` is REVIEW_REQUIRED and unapplied. Runtime and static tests are supplied; PostgreSQL concurrency, SQL acceptance, Node 24 typecheck/lint/build are not certified. RUN547 remains the accepted baseline.


## RUN657 — Testnet payout execution safety

RUN657 changes the shared Testnet operator flag defaults so Pi earnings payout request intake, payout execution and automatic execution are OFF unless each is explicitly configured. The withdrawal processing endpoint independently requires both execution and auto-execution approval. The Testnet payment profile keeps all three flags disabled because the current request endpoint reserves funds immediately; accepting requests without an active settlement/release path could strand user balances. A separate non-reserving request/approval workflow is required before request intake can be enabled independently of execution. No financial transaction, payout, Pi transfer or migration was executed. RUN547 remains the accepted baseline.


## RUN660 — comprehensive project audit and transfer error contract hardening

RUN660 records the project-wide source audit and replaces untrusted `as any` transfer error-code casts in the accept, cancel and decline request routes and the server RPC adapter with a canonical closed allowlist normalizer. Unknown codes map to `TRANSFER_FAILED`; legacy authorization aliases map to `AUTH_REQUIRED`. It adds 17 static project-boundary checks and runtime tests, including Testnet payout defaults and server-only Pi SDK import boundaries. The audit records the captured 2026-12-08 npm audit result (23 findings: 2 critical, 14 high, 6 moderate, 1 low) as an unresolved release blocker. Full Node 24.15.0 typecheck/lint/build, fresh dependency audit, live database acceptance and device validation remain outstanding. No migration, financial record, payout flag, GitHub branch or Vercel deployment was changed. See `docs/RUN660-COMPREHENSIVE-PROJECT-AUDIT-2026-12-09.md`.

RUN660 also makes the RUN650 Marketplace SECURITY DEFINER deny ACLs explicit per function signature. The independent source ACL checker passes for 609 declarations across migrations and held proposals; this is not a substitute for live database catalog verification.


## RUN661 — stale-hold financial boundary and inventory reconciliation

RUN661 hardens `app/api/economy/maintenance/release-stale-holds/route.ts`: privileged RPC JSON is narrowed from `unknown`, malformed rows are discarded, review identifiers are bounded, atomic values are accepted only as safe non-negative integers, and the matured-reward read has a 512 KiB response limit. It regenerates `VERIFIED_MANIFEST.txt` and `MIGRATION-SOURCE-MANIFEST.csv` from the canonical 274 SQL migration files after the project-truth check detected drift. No SQL migration, live database, wallet, payment, payout, entitlement or balance was changed. RUN661 stale-hold static checks pass 10/10 and runtime contract tests pass. The full Node 24.15.x typecheck/build, fresh dependency audit, database acceptance and device E2E remain outstanding.
