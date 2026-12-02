# RUN546 — Discovery & Community Depth

**Date:** 1 December 2026  
**Package:** `gh-connect@0.338.199`  
**Parent candidate:** RUN545 (`0.338.198`)  
**Scope:** Discovery empty/loading/error/action flows; Community directory, membership, invitations, detail hub, board, Chat boundary, polls, events/resources, members and governance.

RUN546 is a generated review candidate derived from RUN545. Its verification is source-only verification scope; no remote environment was mutated. RUN529 remains the user's accepted source of truth unless the user explicitly accepts a later candidate. No Git push, Vercel deployment, Supabase mutation, migration application or secret change was performed.

## Discovery — ten incremental upgrades

1. Search is capped at 120 characters at both the input and state-update boundaries.
2. Retry now emits the canonical `ghc:discover-refresh` event registered by the section refresh coordinator; the old mismatched event name is removed.
3. Category tabs now have stable IDs and move actual keyboard focus with ArrowLeft/ArrowRight/Home/End selection.
4. Empty-state headings and descriptions identify the active object category instead of incorrectly implying every result is a person.
5. Filter-empty recovery clears both saved connection intents and the online-only filter.
6. Online-only filtering remains inactive unless the source provides an explicit server presence signal.
7. Message actions navigate to Messages only after the conversation-creation action returns a conversation ID; failure is surfaced instead of navigating into a nonexistent thread.
8. Follow/unfollow direction is derived from local optimistic state and both canonical following collections, preventing an already-followed user from receiving another Follow action.
9. Optimistic follow state is cleared when the authenticated identity changes.
10. Block, like and pass actions fail closed if their action provider is unavailable; accept/decline promise rejections are caught and surfaced.

Additional verified Discovery boundaries: private/invite-only/secret communities are excluded from public Discovery; services are browse-only and do not start payment flows; result counts use the actual candidate kind; empty sources remain honestly empty.

## Community audit — 8 areas × 10 production controls (80 total)

The matrix below is cumulative: controls already implemented and verified in RUN542–RUN545 are retained; RUN546 closes the additional Discovery and member-directory lifecycle gaps. “Inherited” means the control is present in this candidate from its earlier Community passes, not newly introduced in RUN546.

### 1. Directory, search and discovery

1. **Inherited:** authenticated directory reads use a durable, fail-closed rate limit.
2. **Inherited:** directory responses are private and vary by Cookie/Authorization.
3. **Inherited:** server pagination uses a bounded page size of 100.
4. **Inherited:** malformed pagination and excessive offsets are rejected at the API boundary.
5. **RUN546:** persisted search text is bounded to 120 characters and the persistent search control has a 40px minimum height.
6. **Inherited:** changing search/category resets the page offset.
7. **Inherited:** server-side search/filter fallback is disclosed rather than presented as exhaustive.
8. **Inherited:** My, Managed, Invitations and Discover remain distinct accessible destinations.
9. **Inherited:** tab selection supports keyboard navigation and a single stable scroll owner.
10. **Inherited:** a failed refresh preserves a last-good snapshot only for the same identity/query; unrelated query results are not shown as current.

### 2. Membership, join requests and invitations

1. **Inherited:** membership is confirmed by the authenticated durable join result.
2. **Inherited:** pending approval is not represented as active membership.
3. **Inherited:** joining a Community does not silently join its Chat.
4. **Inherited:** leaving is server-first; local membership is removed only after confirmation.
5. **Inherited:** join-request approval and decline use server-confirmed results.
6. **Inherited:** failed moderation decisions do not mutate the local pending queue.
7. **Inherited:** outgoing join requests come from the authenticated durable request API.
8. **Inherited:** cancellation is reflected only after a durable server response.
9. **Inherited:** invitations are loaded from the durable invitation inbox, not notifications or cached membership hints.
10. **Inherited:** invitation identifiers and membership state are validated before rendering actionable invitation controls.

### 3. Community detail hub and navigation

1. **Inherited:** detail cover/header remains compact on mobile.
2. **Inherited:** Community tabs use a compact horizontal navigation row.
3. **Inherited:** detail content has one stable native scroll region.
4. **Inherited:** board, updates, events, resources, members and Chat remain separate product surfaces.
5. **Inherited:** Community role is fetched from the server and is not granted by cached role hints.
6. **Inherited:** role requests are cancelled when the selected Community or identity changes.
7. **Inherited:** owner/admin-only controls use the verified role.
8. **Inherited:** owner leave visibility respects ownership transfer/role rules.
9. **Inherited:** member welcome/checklist state is kept separate from durable membership authority.
10. **Inherited:** Community outcome and activity summaries are presentation layers, not alternate membership or financial authorities.

### 4. Board, posts, announcements and history

1. **Inherited:** canonical board reads use the authenticated Community posts API.
2. **Inherited:** post reads have a durable fail-closed rate limit.
3. **Inherited:** board history uses a server cursor and bounded page size.
4. **Inherited:** appended posts are deduplicated by durable post ID.
5. **Inherited:** malformed IDs are excluded and rendered post collections are capped.
6. **Inherited:** announcement ordering is memoized without silently truncating older announcements.
7. **Inherited:** pin/hide actions remain server-authorized management operations.
8. **Inherited:** post visibility follows the canonical Community/member policy.
9. **Inherited:** failed writes do not become success-shaped local state.
10. **Inherited:** empty and unavailable board states remain distinguishable from one another.

### 5. Community Chat boundary and messaging

1. **Inherited:** Community membership and Chat membership are separate durable states.
2. **Inherited:** Chat creation/join is an explicit action.
3. **Inherited:** opening a thread cannot silently enroll a member.
4. **Inherited:** Chat-state reads are authenticated, private and rate-limited fail-closed.
5. **Inherited:** Community Chat message reads/writes use the messaging membership boundary.
6. **Inherited:** private groups are not reclassified as Community Chat from a display name.
7. **Inherited:** direct-only calls/profile actions are suppressed for group/Community conversations.
8. **Inherited:** Chat controls are shown only when the server confirms the Chat is enabled and the viewer is a Chat member.
9. **Inherited:** Chat membership does not inherit Community owner/admin privileges automatically.
10. **Inherited:** leaving a Community does not silently mutate unrelated private-group memberships.

### 6. Community polls

1. **Inherited:** polls use a dedicated authenticated API.
2. **Inherited:** poll creation is rate-limited and request-body bounded.
3. **Inherited:** poll questions and choices are bounded and reject control characters.
4. **Inherited:** two to eight distinct non-empty choices are required.
5. **Inherited:** poll close time is bounded to a maximum 30-day window and a minimum one-hour window.
6. **Inherited:** poll creation writes the post and poll atomically through one RPC.
7. **Inherited:** poll listing is scoped to active members and non-deleted Communities.
8. **Inherited:** voting checks membership, open status and option ownership.
9. **Inherited:** a database uniqueness constraint prevents duplicate votes per user/poll.
10. **Inherited:** vote UI waits for server confirmation and viewer vote snapshots are identity-scoped.

### 7. Events, RSVPs and resources

1. **Inherited:** event creation is available only to server-verified Community managers.
2. **Inherited:** event start must be in the future.
3. **Inherited:** event end must follow event start.
4. **Inherited:** virtual meeting links are validated as safe HTTPS URLs.
5. **Inherited:** RSVP state is server-confirmed.
6. **Inherited:** RSVP cancellation is supported and confirmed by the server.
7. **Inherited:** resources are written through the durable Community platform endpoint.
8. **Inherited:** unsafe URL schemes and protocol-relative resource URLs are rejected.
9. **Inherited:** published inline resource guides are readable in the Community experience.
10. **Inherited:** unavailable platform data is not silently represented as a successful empty result.

### 8. Members, governance, moderation and privacy

1. **Inherited:** member-management affordances require server-verified roles.
2. **Inherited:** member API pagination rejects malformed values and bounds page size to 100.
3. **RUN546:** member-directory requests are aborted when the tab or Community changes.
4. **RUN546:** late member responses are fenced by request generation and Community identity.
5. **RUN546:** member-directory responses must explicitly report durable success.
6. **RUN546:** each member page is capped at 50 rows and accumulated client rows are capped at 5,000.
7. **RUN546:** duplicate member IDs are removed before state merge.
8. **RUN546:** member image fields accept HTTPS or same-origin paths only; protocol-relative URLs are rejected.
9. **RUN546:** member pagination trusts only an explicit `hasMore === true` response.
10. **RUN546:** a failed append preserves the existing member snapshot while exposing the unavailable state.

## Verification

- RUN546 Discovery & Community depth contract: **40/40**.
- Full `npm run verify:static`: **passed** (includes RUN546 and the inherited static suite).
- RUN542 Community experience: **14/14**.
- RUN543 Community production: **26/26**.
- RUN544 Community depth: **37/37**.
- RUN545 Messaging production: **37/37**.
- RUN468 touch-target expansion: passed on the RUN545/RUN546 candidate.
- Three changed TSX files passed TypeScript syntax transpilation. `scripts/run-prebuild-checks.mjs --dry-run` discovers **511 checks**, including RUN546; execution was not run locally because the available runtime is Node 22.16.0 while the project requires Node 24.15.0 or newer within Node 24. A dependency-backed typecheck/build remains required under Node 24.

## Vercel build-log diagnosis

The supplied failed deployment cloned branch `testnet` at commit `79c6bee` and built package `0.338.196` (RUN543). Its RUN468 check reported six 36px icon buttons in `components/ghc/message-components.tsx` without the recognised 44px hit-area class. RUN545 (`0.338.198`) already adds `gh-hit-44` to those six ChatHeader controls, and RUN546 retains that fix; the RUN546 candidate's RUN468 check passes. Therefore the supplied failure is evidence that Vercel built the older `0.338.196` commit, not evidence that the newer candidate still fails that check. The candidate must be committed/pushed to the intended `testnet` branch before Vercel can build it.

The install log also reported 23 npm audit vulnerabilities and deprecation notices. RUN546 does not run `npm audit fix --force` or mass-upgrade the dependency tree: dependency remediation requires a separate package-by-package compatibility and security review, with regression/build verification. No dependency versions were changed in this pass.

## Outstanding release gates

- Full `npm run verify:static` passed. Full prebuild execution must still pass in the supported Node 24 runtime; the local environment only supports Node 22.16.0.
- Dependency-backed `tsc --noEmit`, lint and Next.js production build remain to be run in the actual supported environment.
- Testnet database/API integration, Android/Pi Browser acceptance, two-account permissions, real-time reconnect, offline and long-list performance remain outstanding.
- No SQL migration was added or applied by RUN546.
- Production status remains **NOT APPROVED**.
