# Current project truth — 0.338.269 RUN657 (2026-12-08)

**Current package candidate:** `gh-connect@0.338.269`  
**Current source version:** `0.338.269`  
**Current working candidate:** RUN657 (`0.338.269`), derived from RUN656 (`0.338.268`)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN646 adds serialized immutable referral attribution, exact retry semantics and blocked/reversed reward visibility; it preserves existing server-authoritative bonus, curation, listing-fee and marketplace commission boundaries. RUN644 Community governance is inherited. RUN643 adds server-confirmed three-state Community event RSVP; RUN642 hardens Community membership truth and cross-surface social relationship integrity. Its block/restrict list migration `20261207120000_run642_social_privacy_list_rpcs.sql` is REVIEW_REQUIRED and unapplied; no direct table privileges are widened. Follow reads now fail closed during store outages, use durable rate limits and bounded identifier projections; follow notification persistence is awaited and separately observable. Mute and restrict share strict target validation, restrict writes use durable fail-closed rate limits, and authenticated Community directory membership enrichment fails closed instead of presenting an unknown membership state as false.

RUN641's scheduled-message queue and disappearing-message lifecycle remain source-integrated but gated. Its migration `20261207110000_run641_messaging_scheduler_expiry.sql` is unapplied pending review and rehearsal. Scheduled delivery and expiry flags remain off until migration history is reconciled and a trusted worker scheduler is configured. Expiry redacts database content and attachment references only; storage object deletion is not implemented. Group calls remain unavailable without an SFU. End-to-end encryption and device key management are not active.

The canonical six-item primary navigation remains: Feed · Ecosystem · Marketplace · Community · Messages · Profile. RUN554 is historical profile-readiness work and remains a review candidate, not an accepted baseline.

No Supabase migration was applied, no GitHub push or Vercel deployment occurred. Full Node 24.15.x typecheck/build, live PostgreSQL acceptance, multi-account concurrency and browser/mobile/Pi Browser acceptance remain outstanding.

Historical RUN565 notification hardening remains part of the inherited regression baseline.

**Production release status:** NOT APPROVED. RUN657 is a source-only review candidate, not production-certified. RUN547 remains the accepted user-designated baseline.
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
