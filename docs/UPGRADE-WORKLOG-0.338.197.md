# RUN544 — Second-pass Community production readiness

**Package:** `gh-connect@0.338.197`  
**Candidate:** RUN544  
**Parent candidate:** RUN543 (`0.338.196`)  
**Date:** 1 December 2026  
**Authority:** source candidate only; the user-designated RUN529 archive remains the accepted source of truth until the user supersedes it.

## Executive result

RUN544 performs a second-pass audit of Community from first-run empty states through discovery, membership, invitations, board content, polls, Chat separation, events, resources, member directories, moderation and server-side operations. It adds durable Community-scoped polls and tightens read-path throttling, pagination, role authority and stale-request cancellation. Existing RUN543 durable membership, outgoing-request cancellation, events, resources and Chat boundaries are retained.

This is not a claim that every Community feature is now live. The new SQL migration is review-required and unapplied; until it is applied, the new poll API intentionally reports unavailable rather than presenting a false empty list. Group audio/video calling remains infrastructure-gated and is not represented as implemented.

## New upgrades implemented in RUN544

1. Added a dedicated authenticated Community poll API for bounded listing, creation and voting.
2. Added one atomic `SECURITY DEFINER` RPC that creates the Community post and its poll in the same transaction, avoiding orphan post/poll pairs.
3. Restricted poll listing and voting to active Community members; pending, banned and former members cannot participate.
4. Enforced 2–8 non-empty, distinct options, bounded question/option lengths, control-character rejection, a one-hour minimum and a maximum 30-day poll lifetime.
5. Enforced one vote per member per poll, checked that the chosen option belongs to the poll, and rejected votes after closure.
6. Added aggregate vote counts and the current viewer's selected option to the bounded poll list; no voter identity roster is exposed.
7. Added member-facing poll creation, option management, close-duration selection, vote busy/error/success feedback and server refresh after mutations.
8. Distinguished poll loading, unavailable and genuinely empty states; the UI does not invite poll creation when the poll service cannot be verified.
9. Added fail-closed durable read budgets to authenticated Community directory, post, Chat-state and platform reads.
10. Changed member-directory pagination to reject malformed/out-of-range values instead of silently coercing them.
11. Replaced stale client-role checks in member-management affordances, role labels, governance model, admin stats and owner leave visibility with the freshly server-verified role.
12. Abort obsolete role and governance requests when the community/identity changes or the hub unmounts.
13. Added private no-store and authentication variance to the membership-enriched directory response.
14. Bounded the rendered board-post merge to 100 rows, ignored malformed post IDs and memoized announcement ordering without hiding older announcements.
15. Added poll and vote lookup indexes to support Community-scoped reads and option-count aggregation.
16. Scoped cached poll/vote state to the current account and cleared it on account changes or poll-read failure, preventing cross-account vote-state leakage.
17. Added explicit poll-composer validation and failure feedback while preserving the draft for correction.
18. Reset local poll-vote UI state when account-scoped server vote state changes, preventing a previous account's optimistic selection from carrying over.

## Ten-point audit matrix by Community area

The ten checks in each area below are production acceptance criteria. “Existing” means retained and rechecked from earlier work; “RUN544” means newly changed in this candidate; “Gate” means still requires external or live verification.

### 1. First-run, empty and discovery states

1. My Communities has a clear first-run empty state — Existing.
2. Empty state links to Discover — Existing.
3. Empty state offers Create Community — Existing.
4. Suggestions are bounded and do not replace the empty-state explanation — Existing.
5. Search/filter no-result state is distinct from an empty account — Existing.
6. Directory loading uses skeletons and an accessible busy state — Existing.
7. Directory failures are surfaced separately from zero results — Existing.
8. Outgoing requests have loading, unavailable, empty and populated states — Existing.
9. Private/invite-only communities are not exposed by public discovery — Existing RPC contract; live privacy test is a Gate.
10. Authenticated directory reads are fail-closed rate-limited and private/no-store — RUN544.

### 2. Membership, invitations and join requests

1. Active membership is based on the authenticated durable server response — RUN543.
2. Pending requests are not shown as active members — RUN543.
3. Leave updates the UI only after durable confirmation — RUN543.
4. Approval/decline updates local mirrors only after durable confirmation — RUN543.
5. Outgoing request listing is scoped to the authenticated caller — RUN543.
6. A caller can cancel only their own pending request — RUN543 migration.
7. Approval/cancellation races cannot turn an approved member back into a pending/left state — RUN543 migration contract.
8. Invitation acceptance/decline remains durable and account-scoped — Existing.
9. Community membership does not automatically grant Chat membership — RUN543.
10. Two-account, concurrent approval/cancel and account-switch E2E verification — Gate.

### 3. Board, posts and discussion

1. Canonical Community post reads are authenticated and server-authorized — Existing.
2. Keyset pagination uses a bounded look-ahead row — Existing.
3. Invalid cursors and limits are rejected — Existing.
4. Public profile identity is hydrated through the server path — Existing.
5. Community post creation checks active membership — Existing.
6. Ordinary named group chats are not classified as Community records — RUN543.
7. Rendered merged board rows are bounded and malformed IDs ignored — RUN544.
8. Authenticated post reads use a fail-closed durable rate budget — RUN544.
9. Long-list mobile scroll and content-visibility behavior retained — RUN542.
10. Large-feed, slow-network and multi-account browser E2E — Gate.

### 4. Polls and participation

1. Poll create and Community post linkage are one database transaction — RUN544 migration.
2. Only active members can create/list/vote — RUN544 migration.
3. Poll question and option bounds are validated at API and database boundaries — RUN544.
4. Options must be distinct and non-empty — RUN544.
5. Poll duration is bounded to 30 days — RUN544.
6. Vote option must belong to the selected poll — RUN544 migration.
7. One vote per user/poll is enforced by the database key — Existing schema plus RUN544 RPC.
8. Closed polls reject new votes — RUN544 migration.
9. Vote counts and the viewer's own choice are returned without exposing voter identities — RUN544.
10. Apply migration and test duplicate-vote races/rollback on disposable PostgreSQL and Testnet — Gate.

### 5. Chat, member directory and roles

1. Community membership and realtime Chat membership remain separate — RUN543.
2. Chat-state checks are authenticated — Existing.
3. Chat-state reads are fail-closed rate-limited — RUN544.
4. Member directory exposes bounded public identity fields only — Existing.
5. Member directory pagination is strict and bounded — RUN544.
6. Role changes remain server-authorized by the governance RPC — Existing.
7. Manager affordances use a freshly verified role, not a client snapshot — RUN544.
8. Stale role/governance reads are aborted on identity/community changes — RUN544.
9. Ordinary group conversations cannot auto-provision Community Chat membership — RUN543.
10. Realtime two-account join/leave/revocation and role-change tests — Gate.

### 6. Announcements, events and resources

1. Manager-only announcement publishing uses durable RPCs — Existing.
2. Pinned announcements are ordered before unpinned items — Existing.
3. Announcement rendering is memoized and bounded — RUN544.
4. Event creation requires a future start and end after start — RUN543.
5. Server revalidates event time and category — Existing.
6. Optional meeting links require HTTPS — Existing.
7. RSVP state is initialized from server state — RUN543.
8. RSVP cancellation is persisted, not optimistic-only — RUN543.
9. Resource URLs reject unsafe schemes and protocol-relative paths — Existing.
10. Inline resource content is bounded and expandable — RUN543.

### 8. Creation, onboarding and lifecycle

1. Community creation requires an authenticated session — Existing.
2. Creator identity is derived server-side; client-supplied owner IDs are ignored — Existing.
3. Create request bodies are bounded — Existing.
4. Community names are normalized and length-bounded — Existing.
5. Creation mutations are rate-limited with fail-closed behavior — Existing.
6. Creation fee/settlement checks remain on the existing server fee path — Existing; live payment acceptance is a separate gate.
7. Failed creation preserves the user's draft details for correction/retry — Existing.
8. A newly created Community can open from its durable creation snapshot while the directory refreshes — Existing.
9. Privacy/access state remains normalized across create, discovery and join flows — Existing.
10. Community creation does not silently create or enroll the owner in Chat — RUN543.

### 7. Governance, safety and operations

1. Reports are created through the durable platform API — Existing.
2. Report resolution is server-authorized — Existing.
3. Moderation log and reports are read from authenticated server endpoints — Existing.
4. Governance reads include credentials and are aborted when obsolete — RUN544.
5. Manager role is rechecked server-side and fails closed — RUN543/RUN544.
6. Mutation endpoints use bounded request bodies and fail-closed mutation limits — Existing.
7. High-cost authenticated reads now have durable fail-closed budgets — RUN544.
8. Poll RPCs revoke public/anon/authenticated execution and grant service_role only — RUN544 migration.
9. New poll migration is marked REVIEW_REQUIRED and not applied — RUN544.
10. Full static suite, Node 24.15.0 build, disposable PostgreSQL, Testnet, Pi Browser and Android acceptance — Gate.

## New migration

`supabase/migrations/20261201170400_run544_durable_community_polls.sql`

- Adds Community poll create/list/vote RPCs and supporting indexes.
- Uses the existing `gh_posts`, `gh_polls` and `gh_poll_votes` tables.
- Keeps direct client table access denied and RPC execution service_role-only.
- Inventory classification: `REVIEW_REQUIRED`.
- Not applied to Supabase. No migration push, SQL execution, schema change or remote data mutation occurred.

Migration inventory regenerated: 254 source migrations — 125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 126 REVIEW_REQUIRED.

## Verification actually performed

- RUN544 Community depth contract: 37/37.
- RUN543 Community production contract: to be rerun against package 0.338.197.
- RUN542 Community experience contract: to be rerun.
- TypeScript/TSX transpilation syntax check for all nine changed route/component files: passed.
- Migration inventory generator synchronization: regenerated; `--check` still to be rerun.
- Full `npm run verify:static`: not run.
- Full dependency-backed TypeScript check and Next.js build: not run; extracted workspace has no `node_modules`, Node 22.16.0, project requires Node 24.15.0.
- PostgreSQL migration execution, concurrency tests, Testnet RPC checks, RLS/advisor checks, Android/Pi Browser and two-account E2E: not run.
- No Git push, Vercel deployment, environment-secret change or Supabase mutation.

## Remaining hard gates

- Apply and validate RUN543 outgoing-request and RUN544 poll migrations only after target migration-history reconciliation and disposable PostgreSQL rehearsal.
- Verify poll create rollback, duplicate-vote concurrency, poll-close boundary and leave/vote race.
- Verify private-community poll access with two independent accounts.
- Group calls remain unimplemented: the existing RUN541 call path is one-to-one and requires TURN; group calls need SFU infrastructure, group session/participant authorization, signaling fan-out, moderation/host controls and operational monitoring.
- Poll voting is single-choice. Multiple-choice, anonymous voting, scheduled polls and poll editing are not represented as available features.
