# RUN545 — Messages Depth & Production Readiness

**Date:** 1 December 2026  
**Package:** `gh-connect@0.338.198`  
**Parent candidate:** RUN544 (`0.338.197`)  
**Scope:** Messages inbox, direct conversations, private groups, Community Chat boundary, thread history, composer, presence, search and message read paths.

RUN545 is a review candidate derived from the uploaded RUN544 archive. It does not replace the user's designated RUN529 source of truth until explicitly accepted. No remote deployment, Git push, Supabase mutation or secret change was performed.

## Executive result

The second-pass Messages audit reviewed eight areas against ten production-readiness criteria each (80 audit criteria). It implemented the safe, source-level upgrades below and retained the existing durable server authorization and storage model.

### Implemented upgrades

1. Added one canonical messaging conversation classifier. Only an explicit `kind=community`, `isCommunity=true` or `communityId` identifies Community Chat; a generic group name is not sufficient.
2. Separated private group conversations from Community Chat in inbox classification and labels.
3. Added a dedicated Groups inbox filter and keyboard navigation entry.
4. Added a useful empty Groups state that opens the existing private-group creation flow.
5. Removed automatic Community Chat membership enrollment when a user merely opens a conversation.
6. Removed the obsolete `/ensure-member` API route and its client helper. Explicit opt-in Chat join remains through `/api/communities/:id/chat` and its dedicated governance RPC.
7. Namespaced local message drafts by canonical account ID and conversation ID to avoid cross-account draft exposure on shared devices.
8. Implemented actual server-backed older-message pagination using the oldest loaded message timestamp and ID as a stable cursor. Earlier pages are deduplicated and merged chronologically.
9. Added cancellation of obsolete history-page requests when the selected conversation changes, plus scroll-position preservation while older history is prepended.
10. Added a distinct no-results state for inbox search rather than incorrectly displaying the first-run empty-inbox experience.
11. Cleared stale server-search results when a new query starts and retained request cancellation for stale searches.
12. Added a fail-closed durable rate limit to inbox reads and private, authentication-varying cache headers.
13. Parallelized independent conversation-member, self-preference and unread-count reads after conversation IDs are known.
14. Replaced repeated blocked-user array scans in group creation candidates with a `Set` lookup.
15. Bounded draft updates at the same 8,000-character limit enforced by the message API.

## Audit matrix — 80 criteria

Status key: **Existing** = present in the RUN544 source and retained; **RUN545** = newly implemented or hardened; **Gate** = requires further operational or infrastructure validation.

### 1. Inbox and discovery

1. First-run empty state and next actions — Existing.
2. Empty unread state — Existing.
3. Empty message-request state — Existing.
4. Empty Community Chat state — Existing.
5. Empty private-group state and creation action — RUN545.
6. Search-no-results is distinct from an empty inbox — RUN545.
7. Search input length is bounded — RUN545.
8. Inbox read rate limit fails closed — RUN545.
9. Inbox response is private and varies by authentication — RUN545.
10. Initial inbox load, outage recovery and two-account behavior — Gate.

### 2. Conversation identity and lifecycle

1. Canonical Community Chat classification — RUN545.
2. Private group classification is separate from Community Chat — RUN545.
3. Direct-message classification remains distinct — RUN545.
4. Community Chat and private group labels are not conflated — RUN545.
5. Generic group names cannot imply Community membership — RUN545.
6. Opening a Community conversation does not grant Chat membership — RUN545.
7. Explicit Chat join remains a separate authenticated operation — Existing, regression-checked.
8. Conversation pin/archive/mute remain server-confirmed — Existing.
9. Local drafts are scoped to canonical account and conversation — RUN545.
10. Direct-only calls and profile navigation are suppressed in group/community threads — RUN545.

### 3. Thread history and rendering

1. Authenticated membership check before history reads — Existing.
2. Bounded initial history page — Existing.
3. Stable timestamp-plus-ID cursor for older pages — RUN545.
4. Durable message-ID deduplication — RUN545.
5. Chronological merge after pagination — RUN545.
6. Older-page request cancellation on thread switch — RUN545.
7. Scroll position preservation while prepending history — RUN545.
8. Distinct local-window expansion versus server pagination — RUN545.
9. Long-thread rendering remains bounded by the visible window — Existing.
10. Large-scale load, concurrent sends and two-device ordering — Gate.

### 4. Composer and delivery

1. Server-derived sender identity — Existing.
2. Bounded JSON and body length — Existing.
3. Client draft length aligned with server contract — RUN545.
4. Conversation-specific draft persistence — Existing, account-scoped in RUN545.
5. Durable client-message idempotency — Existing.
6. Retry behavior avoids replaying permanent authorization failures — Existing.
7. Optimistic state is not treated as durable success — Existing.
8. Offline outbox reconciliation — Existing; device/network acceptance remains Gate.
9. Attachment ownership validation — Existing.
10. Delivery under flaky networks and concurrent account refresh — Gate.

### 5. Presence and read state

1. Presence is conversation-member scoped — Existing.
2. Presence failure does not block messaging — Existing.
3. Typing heartbeat expires — Existing.
4. Stop-typing cleanup on thread exit — Existing.
5. Read receipts are authenticated and rate-limited — Existing.
6. Delivery/read receipt persistence — Existing.
7. Unread counts come from the durable RPC — Existing.
8. Mark-all-read reports durable partial failure honestly — Existing.
9. Background/foreground reconciliation — Existing.
10. Multi-device presence race and receipt ordering tests — Gate.

### 6. Media and attachments

1. Owned-media authorization before send — Existing.
2. Attachment count and request size bounded — Existing.
3. Durable URLs only; blob/data URLs excluded from hydration — Existing.
4. Voice-note metadata preserved — Existing.
5. Media previews scoped to loaded message history — Existing and labelled honestly.
6. Complete shared-media archive pagination — Gate.
7. Upload cancellation and retry across app lifecycle — Existing foundation; device acceptance Gate.
8. Malware/content scanning and retention policy — Gate.
9. Signed/private media delivery review — Gate.
10. Multi-file upload interruption/recovery on Android — Gate.

### 7. Search and conversation controls

1. Server-side membership-checked indexed search — Existing.
2. Search query length and page bounds — Existing.
3. Stale search request cancellation — Existing.
4. Stale results cleared while a new search runs — RUN545.
5. Search errors remain distinct from zero results — Existing.
6. Conversation pin/archive/mute preference writes are checked — Existing.
7. Search pagination beyond the first server page — Gate.
8. Search result jump-to-message positioning — Gate.
9. Retention/deletion behavior in indexed search — Gate.
10. Search latency and index performance at production scale — Gate.

### 8. Private groups, Community Chat and governance

1. Private groups have a distinct inbox filter — RUN545.
2. Community Chat requires explicit Community identity — RUN545.
3. Community membership does not automatically grant Chat membership — Existing and regression-checked.
4. Generic message writes do not auto-provision members — Existing.
5. Explicit Community Chat create/join/review RPCs remain authoritative — Existing.
6. Group creation excludes blocked accounts — RUN545 performance hardening.
7. Group invitation and acceptance remain server-side — Existing.
8. Direct-only call/profile actions are hidden for private groups and Community Chat — RUN545.
9. Group membership removal and revocation reconciliation — Existing foundation.
10. Group calls / SFU participant lifecycle and multi-account governance acceptance — Gate; not represented as available.

## Focused verification performed

- RUN545 Messaging production contracts: **37/37**.
- RUN544 Community depth contracts: passed.
- RUN543 Community production contracts: passed.
- RUN542 Community experience contracts: passed.
- RUN505 inbox outage-integrity contracts: 7/7.
- RUN476 message send-receipt contracts: passed.
- RUN475 message-store write contracts: passed.
- RUN478 conversation preference truth: 8/8.
- RUN540 message-header density: 11/11.
- RUN468 44px touch-target contract: passed.
- RUN541 direct-calling foundation: 18/18; private group/Community Chat call affordances are now explicitly suppressed.
- Messaging bounded JSON: 28/28.
- Message hydration/media contract: 5/5.
- RUN284 single-owner message write: 5/5.
- Phase 3 messaging idempotency: 10/10.
- Phase 5 messages and notifications: 19/19.
- Phase 6 messaging inbox: 8/8.
- TypeScript/TSX syntax transpilation for seven changed source files: passed.

## Verification not performed

- Full `npm run verify:static` was attempted twice. It reaches the independent UI/navigation/responsive audit and stops on its existing Community directory width/spacing assertion: source currently uses `max-w-2xl space-y-2.5 px-3 pb-8 pt-2 sm:px-5`, while that checker expects `max-w-2xl space-y-3 px-3 pb-8 pt-3 sm:px-5`. This is outside the Messages scope and was not changed. The complete static suite therefore remains unverified.
- Full `prebuild:checks` execution; only its dry-run manifest is checked.
- Dependency-backed TypeScript project check or Next.js production build. The extracted workspace has no `node_modules`, current Node is 22.16.0, and this project requires Node 24.15.0.
- PostgreSQL/Testnet execution or migration application. RUN545 adds no SQL migration.
- Android/Pi Browser, offline/online handoff, push notification, real-time multi-device and two-account end-to-end acceptance.
- Git push, Vercel deployment, Supabase mutation or environment-secret change.

## Remaining production gates

- Run full static suite and production build under Node 24.15.0 with lockfile-installed dependencies.
- Exercise DM, private group, Community Chat and message-request flows using at least two independent authenticated accounts.
- Verify explicit Chat join/leave/revoke races and confirm opening a thread never changes membership.
- Verify cursor pagination with timestamp collisions, deleted messages, attachment-heavy pages and concurrent new messages.
- Verify account switching on a shared device does not reveal or restore another account's drafts.
- Complete Android/Pi Browser network interruption and attachment upload acceptance.
- Group voice/video calling remains a separate infrastructure project requiring SFU, signaling fan-out, participant authorization, host/moderator controls, abuse handling and operational monitoring.

**No remote state was changed. RUN545 is a source candidate only.**
