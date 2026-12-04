# SOURCE OF TRUTH — RUN604 review candidate (2026-12-03)

RUN547 (`0.338.200`) remains the user's accepted baseline. RUN604 (`gh-connect@0.338.236`) is the latest source-only working candidate, derived from RUN603 (`0.338.235`); it is not accepted or production-certified.

**Current source version:** `0.338.236`

**Latest generated review candidate (4 December 2026):** RUN620, derived from the supplied RUN619 archive. RUN620 contains source-only Community, Messages, Profile and Feed UX changes; it is not user-accepted, deployed or production-certified. The previously designated source baseline remains unchanged until the user explicitly accepts a successor. See `docs/RUN620-COMMUNITY-MESSAGES-PROFILE-AND-FEED-UX-AUDIT-2026-12-04.md`.

RUN601 additionally binds creator reward funding actor attribution to the verified server session rather than caller-supplied `operatorId`. Phase 10 is active in RUN604: the platform acceptance meta-gate now requires all Phase 10 source/runtime regression checks in both prebuild and static verification. The navigation/media source and runtime tests were found missing from `verify:static` and have now been added. Supabase migrations remain unapplied until after Phase 10. Node 24.15.x dependency-backed checks, browser/device, database rehearsal and Testnet/operator acceptance remain outstanding. No GitHub push, Vercel deployment, provider action or live financial mutation was performed.

# SOURCE OF TRUTH — RUN592 review candidate (2026-12-03)

RUN547 (`0.338.200`) remains the user's accepted baseline. RUN592 (`0.338.224`) is the latest source-only review candidate, derived from RUN591; it is not accepted or production-certified. Phase 6 messaging/communication source implementation is closed for programme sequencing with live push, TURN, media lifecycle, two-device and operational acceptance explicitly outstanding. Phase 7 discovery, matching, search and recommendations has started; search now fails closed on rate-limit/database/source errors. No GitHub push, Vercel deployment, production migration, provider action or live financial mutation was performed.

# SOURCE OF TRUTH — RUN591 review candidate (2026-12-03)

RUN547 (`0.338.200`) remains the user's accepted baseline. RUN591 (`0.338.224`) is the latest source-only review candidate, derived from RUN590; it is not accepted or production-certified. Phase 5 commerce implementation is closed for programme sequencing with outstanding refund/dispute/review/payout and end-to-end operational acceptance items explicitly recorded. Phase 6 messaging and communication work has started. No GitHub push, Vercel deployment, production migration, provider action or live financial mutation was performed.

## RUN590 (2026-12-03) — Phase 4 implementation closeout + Phase 5 start
- RUN590 (`0.338.224`) is the current review candidate derived from RUN589; RUN547 (`0.338.200`) remains the accepted baseline.
- The mounted wallet now requires account-bound server identity and ledger reconciliation before showing GHC available/pending/locked amounts; local/domain cached balances are not used as financial fallbacks.
- Phase 4 implementation sequencing is closed, but production financial certification remains open for disposable-Postgres concurrency, target DB/RLS reconciliation, provider/Testnet and end-to-end acceptance.
- Phase 5 has started with the mounted Marketplace screen and durable server order/payment authority. See `docs/phase4/RUN590-PHASE4-FINANCIAL-CLOSEOUT.md` and `docs/phase5/RUN590-PHASE5-MARKETPLACE-COMMERCE-START.md`.
- No live financial mutation, production migration, provider call, GitHub push or Vercel deployment was performed.

## RUN589 (2026-12-03) — Phase 3 implementation closeout + Phase 4 discovery start
- RUN589 (`0.338.224`) is a review candidate derived from RUN588; RUN547 (`0.338.200`) remains the accepted baseline.
- Wallet read state now invalidates on canonical identity change, aborts prior reads and rejects stale or wrong-account server snapshots.
- Session lifecycle, onboarding server completion, profile/public identity hydration, media ownership boundaries and settings/security controls have been audited and recorded in `docs/phase3/RUN589-PHASE3-IDENTITY-ACCOUNT-ISOLATION-CLOSEOUT.md`.
- Phase 4 begins with wallet, ledger, transfer, payment, earnings, withdrawal, rewards, membership and Pi-consent authority mapping. No financial mutations or migrations are included; see `docs/phase4/RUN589-PHASE4-WALLET-PAYMENTS-ECONOMY-DISCOVERY.md`.
- Focused audit: `npm run audit:run589`; RUN589 gate is included in `verify:static` and `prebuild:checks`.
- Phase 3 implementation closeout is not production acceptance: real two-account browser E2E, Node 24 build/typecheck/lint, accessibility, performance and operational evidence remain open.
- No remote push, deployment, database/provider mutation or production migration was performed.

## RUN588 (2026-12-03) — Phase 2 closeout candidate and Phase 3 identity lifecycle start
- RUN588 (`0.338.224`) is a review candidate derived from RUN587; RUN547 (`0.338.200`) remains the accepted baseline.
- Home now has a semantic page hierarchy header and centered responsive discovery/feed content. Existing feed ranking, account-scoped preferences, moderation, publishing, and post interactions remain domain-owned.
- Phase 2 implementation closeout is recorded, but supported Node 24 build/typecheck/lint and browser/device, screen-reader and measured performance acceptance remain open.
- Phase 3 begins with monotonic identity transition fencing, stale async response rejection and canonical identity clearing on sign-out. Onboarding/profile data and API ownership changes are not yet made.
- No remote push/deployment, migration, provider mutation, secret rotation or scheduler activation occurred.

## RUN587 (2026-12-03) — Phase 2 Home/Feed continuation and Phase 3 preparation
- RUN587 (`0.338.224`) is a review candidate derived from RUN586; RUN547 (`0.338.200`) remains the accepted baseline.
- Composer presentation now adopts the canonical FoundationCard primitive in an opt-in scope. Feed-only post cards map radius, border and elevation to canonical design tokens; profile/community card styling is intentionally unchanged.
- Feed ranking, account-scoped preferences, post mutations, visibility and moderation ownership remain unchanged.
- Phase 3 entry audit documents current app-shell identity gate, IdentityService, onboarding steps, profile and settings ownership. No authentication, session, PIN, schema or consent behavior changed.
- Node 24 build/typecheck/lint and browser/device acceptance remain release gates. No remote deployment or database mutation.

# SOURCE OF TRUTH — RUN586 review candidate (2026-12-03)

RUN547 (`0.338.200`) remains the user's accepted baseline. RUN586 (`0.338.224`) is the latest source-only review candidate, derived from RUN585; it is not accepted or production-certified. Phase 1 architecture/design-system foundation is closed for progression; Node 24 build/typecheck/lint, browser/device acceptance and release verification remain open. Phase 2 Home/Feed reconstruction has started on the mounted `EnhancedFeedScreen`, with its initial foundation adoption documented in `docs/phase2/RUN586-PHASE1-CLOSEOUT-PHASE2-HOME-FEED-START.md` and `docs/phase2/RUN586-HOME-FEED-RECONSTRUCTION-PLAN.md`. No GitHub push, Vercel deployment, remote database/provider mutation, secret rotation or scheduler activation occurred.

# GreenHaven source of truth

**Authoritative user-supplied baseline:** RUN547 (`0.338.200`), explicitly accepted by the user.  
**Current review candidate:** RUN586 (`gh-connect@0.338.224`), derived from RUN585.  
**Current source version:** `0.338.224`

RUN547 remains the accepted user-designated source of truth. RUN586 is review-only and does not replace RUN547 until the user explicitly approves it. RUN586 closes the Phase 1 architecture foundation for progression and begins Phase 2 Home/Feed reconstruction. Earlier RUN584 navigation authority and domain/source inventory remain part of its inherited architecture record.

RUN576 adds a deployment preflight that verifies package/lock/app-release synchronization, Node 24.15.0 pinning, Vercel install/root/cache/build configuration and the actual RUN562 110/110 onboarding contract. The reported 109/110 failure does not reproduce in the uploaded RUN575 source; compare the failed Vercel commit/artifact with this source before concluding the remote issue is resolved. See `docs/RUN576-VERCEL-DEPLOYMENT-PREFLIGHT-2026-12-03.md` and `docs/UPGRADE-WORKLOG-RUN576-2026-12-03.md`. RUN576 is review-only; RUN547 remains accepted until explicit approval.

RUN575 unifies bounded accessible search inputs and the shared filter workspace across twelve released surfaces while preserving domain-owned query, permission and pagination logic; Events and Services now use the same collapsible filter panel and active-filter summary. See `docs/RUN575-SEARCH-FILTER-UNIFICATION-2026-12-03.md` and `docs/UPGRADE-WORKLOG-RUN575-2026-12-03.md`. RUN575 is review-only; RUN547 remains the accepted baseline until explicit user approval.
 RUN557 (`0.338.210`) remains documented as a historical profile/Community production-hardening increment. RUN562, RUN561, RUN560, RUN549, RUN550, RUN551, RUN552, RUN553, RUN554, RUN555, RUN556, RUN557 and RUN558 are generated review candidates and do not replace RUN547 until the user explicitly approves a candidate. RUN550 includes the Pass 40 canonical-navigation documentation repair and the composer/Community hardening described in `docs/RUN550-COMPOSER-COMMUNITY-HARDENING-2026-12-02.md`. RUN551 corrects a stale prebuild assertion for the already-normalized Community poll status; see `docs/RUN551-POLL-STATUS-PREBUILD-REPAIR-2026-12-02.md`. RUN552 hardens post/poll/challenge composition, including truthful offline behavior, bounded photo admission, duplicate poll-option rejection and single-flight submit controls; see `docs/RUN552-COMPOSER-PRODUCTION-READINESS-2026-12-02.md`. RUN553 deepens composer lifecycle, video admission and failed-attachment recovery, confirmed-member Community Board targeting, stale-target handling, offline post fail-closed behavior, and durable poll confirmation; see `docs/RUN553-COMPOSER-COMMUNITY-SECOND-PASS-2026-12-02.md`. RUN554 audits owner profile cards, tabs, timeline, media library, Community memberships, listings, About, professional identity and achievements; see `docs/RUN554-PROFILE-USER-PROFILE-SECOND-PASS-2026-12-02.md`. RUN555 carries the profile post-card saved-state signal through initial and paginated timeline mapping, and upgrades the Edit Profile sheet with modal semantics, keyboard focus containment and focus restoration; see `docs/RUN555-PROFILE-POST-CARD-AND-EDITOR-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.208.md`. RUN556 deepens the Profile → Communities membership list and Dashboard modal lifecycle; see `docs/RUN556-PROFILE-COMMUNITY-DEEP-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.209.md`. RUN557 repairs the structured feed cursor type mismatch exposed by the Vercel build and hardens profile membership, Community Board/discussion pagination and drafts, member-directory pagination, announcement/event/resource publishing, HTTPS links and explicit Chat access verification; see `docs/RUN557-PROFILE-COMMUNITY-PRODUCTION-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.210.md`. RUN558 repairs the RUN557 declaration-order TypeScript failure and hardens Rewards balance/ledger integrity, bounded cursor pagination, achievements hydration, keyboard tab focus, and durable post-reward analytics; see `docs/RUN558-REWARDS-DEEP-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.211.md`. RUN559 hardens Membership status/recovery truth, lifecycle history, plan discovery and accessibility, and adds a Vercel Next.js root guard; see `docs/RUN559-MEMBERSHIP-PRODUCTION-SECOND-PASS-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.212.md`. RUN560 repairs the Rewards achievement type contract reported by Vercel, centralizes membership privileges in a shared pure catalogue, adds server-side feature-level checks for VVIP business-page messaging, and makes entitlement and numeric plan-limit rollout status explicit in Membership purchase flows; see `docs/RUN560-MEMBERSHIP-ENTITLEMENT-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.213.md`.

Preserve the established Next.js, Supabase and Pi architecture and existing authorization, financial, membership, RLS and durable-state boundaries. Community membership and Community Chat participation remain separate. The visible six-item bottom navigation is Feed · Ecosystem · Marketplace · Community · Messages · Profile. Discover remains available through the header shortcut beside Cart; Cart retains its live item count, and the Notification Bell is visible on the Feed header. Matches remains a secondary/deep-link tab and Wallet remains an overlay.

External blockers remain: Testnet and Mainnet migration histories must be reconciled against their target databases before promotion; supported Node 24 build, Testnet, two-account and device acceptance are also outstanding. This source-only candidate does not imply a remote push. No production database or provider mutation was performed. A source-only social keyset-pagination migration was added but not applied; the remote-push schema and scheduler remain separate proposals. No Supabase mutation, Git push, Vercel deployment or secret change occurred. Production remains **NOT APPROVED**.

## Legacy documents

The legacy documents section retains historical release records and verification fixtures for traceability. Their old version pointers do not override the accepted RUN547 baseline or this current candidate record.
The RUN385 harmonized-programme increment remains documented in `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md`; its historical RUN548 follow-on record remains `docs/UPGRADE-WORKLOG-0.338.201.md`. These are historical traceability references, not the current candidate.

## Historical Testnet evidence — RUN333

The following marker is retained solely for legacy verification and does not describe the current source baseline: **RUN333 — Existing Testnet security reconciliation** recorded 46 entries in its historical Testnet snapshot. This historical evidence is not a claim that the present Testnet database has the same state.

## Historical roadmap marker — RUN329

Legacy verification marker only: **RUN329 Phase 4 source closeout and Phase 5 five-run / 50-upgrade programme**. This describes an earlier roadmap checkpoint and is not the current RUN550 scope or source version.

Release execution requires explicit operator approval. This source-only candidate does not push to GitHub, deploy to Vercel, apply migrations or mutate live provider/database state.

RUN556 adds the Profile → Communities membership-list deepening and Dashboard modal keyboard/focus lifecycle hardening; see `docs/RUN556-PROFILE-COMMUNITY-DEEP-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.209.md`. RUN557 repairs the feed cursor contract and adds the profile/Community safeguards documented in its report. RUN547 remains the accepted baseline.

RUN561 adds the Membership benefit snapshot and canonical tier-limit policy; see `docs/RUN561-MEMBERSHIP-BENEFIT-INTEGRATION-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.214.md`. RUN562 hardens the four-digit local device PIN and the complete five-step onboarding flow; see `docs/RUN562-ONBOARDING-DEVICE-PIN-PRODUCTION-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.215.md`. RUN547 remains the accepted baseline until the user explicitly approves a newer archive.

RUN563 adds concealed-by-default six-digit transaction/withdrawal PIN fields with explicit per-field reveal controls across setup, change and recovery reset. It preserves server-side hash, weak-PIN, durable lockout and proof-boundary enforcement. The PIN is currently wired to Pi withdrawals only; other transaction categories remain separately authorized. See `docs/RUN563-TRANSACTION-PIN-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.216.md`. RUN547 remains accepted until explicit user approval of a newer candidate.

RUN564 audits the notification bell, list, category buckets, read/dismiss/mark-all actions, deep links, preferences, push surfaces and authenticated APIs. It adds independent unified/social/economy/announcement source-health tracking and truthful partial-sync/offline/unavailable status without changing storage schema or server authorization boundaries. See `docs/RUN564-NOTIFICATION-PRODUCTION-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.217.md`. RUN547 remains the accepted baseline until the user explicitly approves a newer archive.


RUN565 adds a second-pass notification-system hardening increment: complete server-side GHC mark-all, consistent authenticated read throttling and no-store handling, stricter social/announcement action validation, bounded keyset cursor support for economy history, and preservation of pre-existing browser push subscriptions after a failed server registration, and exact canonical unread counts so the bell does not undercount beyond the first page. It corrects the delivery capability declaration so subscription-management endpoints are not confused with an operational remote sender. No remote sender is enabled and no migration is applied. RUN547 remains the accepted baseline until explicit approval of a newer archive.


RUN566 adds cross-source Load older pagination, deterministic social timestamp+ID pagination, older-page retention and account-switch invalidation; a disabled-by-default Web Push sender Edge Function with durable outbox processing; explicit per-device push registration and opt-out; browser endpoint release on account switch; and aggregate delivery metrics, a durable worker heartbeat and a separate Vault-backed Supabase Cron scheduler proposal. The app only reports remote delivery ready after a recent heartbeat. The social cursor migration source is unapplied; the push schema remains an unapproved proposal; no secrets, scheduler, Supabase or Vercel deployment were changed. See `docs/RUN566-NOTIFICATION-DELIVERY-AND-HISTORY-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.219.md`. RUN547 remains accepted until explicit user approval of a newer candidate.


RUN567 hardens the Web Push worker: request batches are capped at 20, deterministic local subscription/envelope faults fail permanently instead of consuming repeated retries, transient provider/network failures use an explicit bounded classification, and worker Bearer credentials are parsed and length-bounded before constant-time comparison. A read-only audit of the single connected Supabase project (`jhlsjnmfpakvibuuoygx`) found 247 migration records ending at `20261126161651`, no RUN566 social-pagination migration, no remote-push tables, no deployed Edge Functions, and `pg_cron`/`pg_net` not installed (Vault is installed). The project metadata does not identify Testnet or Mainnet, so no migration, deployment, secret or scheduler mutation was safe or performed. Deno and Supabase CLI are unavailable locally; no Deno lockfile was fabricated. See `docs/RUN567-NOTIFICATION-ACTIVATION-READINESS-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.220.md`. RUN547 remains the accepted baseline; RUN567 is review-only; production remains NOT APPROVED.

RUN569 separates the Supabase Deno notification worker from the Next.js TypeScript project. The existing Deno import map remains the source of the pinned `web-push@4.0.0` npm dependency; only the worker directory is excluded from root Next.js type validation. No runtime, delivery, schema or release-activation behavior changes. See `docs/RUN569-DENO-EDGE-TYPESCRIPT-BOUNDARY-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.222.md`. RUN547 remains the accepted baseline; RUN569 is review-only; production remains NOT APPROVED.

RUN570 repairs the payout stale-recovery safety gap: a request that entered execution but lacks a bound Pi provider ID is ambiguous, not safely refundable, because Pi creation precedes database binding. Only never-started attempt-0 reservations may be auto-released; attempted no-ID requests are surfaced for operator/provider reconciliation. The worker retries the same idempotent provider-ID bind once after a lost response. RUN520 remains withheld from Testnet pending review of this corrected source. See `docs/RUN570-PI-PAYOUT-AMBIGUOUS-RECOVERY-REPAIR-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.223.md`. RUN547 remains the accepted baseline; RUN570 is review-only; production remains NOT APPROVED.


RUN571 refines the device-lock and six-digit transaction/withdrawal PIN entry surfaces: compact field sizing, reduced explanatory copy, and icon-only inline visibility controls. Existing PIN policies and security boundaries are preserved. See `docs/RUN571-PIN-ENTRY-UX-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.224.md`. RUN547 remains the accepted baseline; RUN571 is review-only; production remains NOT APPROVED.

RUN604 adds a fail-closed refund confirmation boundary: the operator-key endpoint can create a refund request but cannot record a provider-confirmed or failed outcome from caller-supplied JSON. A provider-verified adapter is required before the refund RPC may be called. This closes a source-level financial integrity weakness; it does not implement provider refund verification or claim refund execution readiness. See `docs/RUN604-PHASE1-10-AUDIT-REFUND-VERIFICATION-BOUNDARY-2026-12-03.md`.
