# RUN547 — Discovery & Community Second-Pass Production Hardening

**Date:** 1 December 2026  
**Package:** `gh-connect@0.338.200`  
**Parent candidate:** RUN546 (`0.338.199`)  
**Working source:** user-supplied `GREENHAVEN-0.338.199-RUN546-DISCOVERY-COMMUNITY-DEPTH-2026-12-01.zip`

RUN547 is a generated review candidate and this worklog records source-only verification scope. RUN529 remains the user's accepted source of truth unless the user explicitly approves a later candidate. No SQL migration was added or applied. No Git push, Vercel deployment, Supabase mutation or secret change was performed.

## Discovery — second-pass audit and implementation

The second pass covers empty/loading/error states, object integrity, privacy, ranking, search, actions and runtime boundaries.

1. **Public Community privacy boundary:** only explicitly `public`, `active` or `quiet` Communities are discoverable. Private, approval/request, invite-only, secret, malformed-privacy and unknown-lifecycle records are excluded.
2. **Event privacy:** Events inherit the public-Community discovery boundary; events attached to private or invite-only Communities no longer leak into the public Events category.
3. **Activity privacy:** Board activities inherit the same public-Community boundary; private Community questions, resources and polls do not leak into public Discovery.
4. **Event validation:** malformed IDs, empty titles, invalid timestamps, invalid end-before-start ranges and expired events are skipped rather than crashing the category mapper.
5. **Event time ordering:** upcoming and currently-running Events are ordered chronologically, with explainable relevance as a tie-breaker.
6. **Stable object identity:** event/activity candidate IDs are namespaced by Community to prevent collisions between different Communities.
7. **Activity integrity:** hidden/deleted records and duplicate/malformed post IDs are excluded; content is normalized and bounded.
8. **Service listing integrity:** local listing payload size is capped; only active, non-deleted service/opportunity records with valid IDs and sellers are considered; invalid negative/non-finite prices are rejected; at most 1,000 rows are materialized.
9. **Bounded query/results:** requested result limits are normalized to finite integers and capped at 100.
10. **Object-aware search:** search includes tags, reason details, region/location, Community name, service category, activity type and privacy metadata, not only title/subtitle.
11. **Date presentation:** malformed Event dates render as “Date TBA” rather than “Invalid Date”.
12. **Action concurrency:** follow/unfollow and accept/decline actions use in-flight locks to prevent duplicate taps from starting overlapping mutations.
13. **Preference reliability:** rejected profile preference saves are caught and surfaced; selected Discovery intents reset when the authenticated identity changes.
14. **Existing RUN546 controls retained:** bounded search input, category keyboard focus, category-specific empty states, correct retry event, filter recovery, fail-closed actions and server-confirmed conversation navigation.

## Community — eight areas × ten production controls (80 total)

This is a cumulative control matrix. RUN547 closes the newly identified gaps; controls marked *retained* are already implemented and regression-verified from RUN542–RUN546.

### 1. Directory, search and discovery

1. Directory query changes cancel the previous request at the network layer.
2. The social client forwards `AbortSignal` to the authenticated JSON transport.
3. Request-generation fencing prevents older results overwriting newer queries.
4. Authenticated identity fencing prevents a previous account response being applied to the next account.
5. The 15-second hard timeout aborts the underlying request, not only the loading indicator.
6. Same-query refresh failures preserve the last-good directory snapshot.
7. Duplicate Community IDs are collapsed before rendering.
8. Community IDs and names are validated, sanitized and bounded.
9. Cover images accept only HTTPS or same-origin paths; protocol-relative URLs are rejected.
10. Member hints, role projections, categories, tags, rules and welcome text are bounded and normalized.

### 2. Membership, join requests and invitations

1. Join mutations are single-flight across rapid repeated taps.
2. Offline join attempts stop before calling the membership action.
3. Pending approval remains distinct from confirmed active membership. *Retained*
4. Community membership never silently creates or joins Community Chat. *Retained*
5. Invitation inbox reads are abortable.
6. Invitation responses are fenced by active identity.
7. Invitation materialization is capped at 100 rows.
8. Invitation and Community IDs are validated before actionable rows are built.
9. Invitation read failures preserve the last confirmed invitation snapshot and expose unavailable state.
10. Unknown Community privacy values fail closed; Community creation rejects unsupported privacy values before fee settlement.

### 3. Community detail hub and navigation

1. Platform detail reads are abortable when the selected Community changes.
2. Platform responses are fenced by the active account identity.
3. Platform snapshots are capped to the latest 30 opened Communities.
4. Management role continues to come from the authenticated server role endpoint. *Retained*
5. Role checks are cancelled when the Community or account identity changes. *Retained*
6. Detail tabs remain separate surfaces for Board, announcements, events, resources, members and Chat. *Retained*
7. Account switch clears account-owned Community snapshots and local hints. *Retained*
8. Only durable platform responses update the selected detail snapshot. *Retained*
9. Selection remains keyed by validated Community ID, not display name. *Retained*
10. Cached role and outcome summaries remain presentation-only and cannot grant management authority. *Retained*

### 4. Board, posts, announcements and history

1. Canonical Board reads continue to use the authenticated Community posts API. *Retained*
2. Board history uses the server cursor and bounded page size. *Retained*
3. Appended posts are deduplicated by durable post ID. *Retained*
4. Rendered Board rows are capped to a bounded window. *Retained*
5. Transient read failures preserve the last confirmed Board snapshot. *Retained*
6. Request-generation fencing prevents stale Community responses replacing the active Board. *Retained*
7. Search, sorting and “mine” filters remain presentation-only and do not mutate server ordering. *Retained*
8. Hidden/deleted posts are excluded from public Discovery activity projections (RUN547).
9. Pin, hide and publish actions remain server-authorized; failed writes do not become success-shaped state. *Retained*
10. Announcement ordering remains memoized and pinned-first without silently truncating historical announcements. *Retained*

### 5. Community Chat boundary and messaging

1. Community membership and Chat membership remain separate durable states. *Retained*
2. Chat creation is an explicit manager action. *Retained*
3. Chat joining is an explicit member action. *Retained*
4. Opening a Community conversation cannot silently enroll a member. *Retained*
5. Direct-only calls and profile actions are suppressed for group/Community conversations. *Retained*
6. Chat-state reads and writes use authenticated server routes. *Retained*
7. Community owner/admin status does not silently confer Chat membership. *Retained*
8. Leaving a Community does not mutate unrelated private-group memberships. *Retained*
9. Chat membership is rechecked before exposing the Chat action. *Retained*
10. Chat controls require enabled server state and confirmed Chat membership. *Retained*

### 6. Community polls

1. Polls use the dedicated authenticated API. *Retained*
2. Poll reads require explicit durable success. *Retained*
3. Poll cache keys include canonical account identity and Community ID. *Retained*
4. Failed refreshes preserve the last confirmed poll snapshot (RUN547).
5. Poll responses are fenced against account changes (RUN547).
6. Poll rows are validated and capped at 30 before caching (RUN547).
7. Poll cache is capped at 30 Community snapshots (RUN547).
8. Poll creation uses the atomic server RPC and bounded input validation. *Retained*
9. Vote UI waits for durable server confirmation. *Retained*
10. Database uniqueness prevents duplicate votes per user/poll. *Retained*

### 7. Events, RSVPs and resources

1. Event creation is restricted to server-verified managers. *Retained*
2. Event start must be in the future. *Retained*
3. Event end must follow event start. *Retained*
4. Virtual meeting links require safe HTTPS URLs. *Retained*
5. RSVP state is server-confirmed and supports cancellation. *Retained*
6. Discovery skips malformed Event IDs/titles/timestamps (RUN547).
7. Discovery excludes expired Events (RUN547).
8. Discovery excludes Events belonging to private/invite-only Communities (RUN547).
9. Resource URLs reject unsafe schemes and protocol-relative URLs. *Retained*
10. Resource creation and inline guide content remain bounded and durable. *Retained*

### 8. Members, governance, moderation and privacy

1. Member directory pagination remains bounded to 50 rows per UI page. *Retained*
2. Member directory requests abort when tab/Community changes. *Retained*
3. Request-generation and Community identity fencing reject stale responses. *Retained*
4. Member directory responses require explicit durable success. *Retained*
5. Member rows deduplicate by durable member ID. *Retained*
6. Accumulated member rows remain capped at 5,000. *Retained*
7. Member photos accept safe HTTPS URLs or same-origin paths; credential-bearing URLs are rejected (RUN547).
8. Member role labels are allowlisted to owner/admin/moderator/member (RUN547).
9. Moderation affordances continue to require server-verified roles. *Retained*
10. Governance reads remain authenticated and cancellable; failed moderation writes do not mutate local report state. *Retained*

## Additional source repair required for build integrity

The supplied RUN546 archive did not contain the root `.env.example`, although the project explicitly retains it in `.gitignore` and `.vercelignore` and numerous prebuild/static contracts require it. RUN547 restores the credential-free root template from the same `testnet` branch commit `79c6bee` used in the supplied Vercel log. The template keeps payout/A2U execution disabled by default and all privileged credentials blank; the separately documented Preview-only Testnet activation profile remains separate. This restores an omitted configuration artifact; it does not configure or activate any secret/provider.

## Verification performed

- RUN547 Discovery & Community second-pass contract: **52/52**.
- RUN546 Discovery & Community: **40/40**.
- RUN542 Community experience: **14/14**.
- RUN543 Community production: **26/26**.
- RUN544 Community depth: **37/37**.
- RUN545 Messaging production: **37/37**.
- RUN468 touch-target expansion: passed.
- RUN449 environment-template restoration: **6/6**.
- RUN541 direct calling foundation: **18/18**.
- RUN451 Testnet activation profile: **5/5**.
- RUN314 screen experience: **15/15**.
- Dependency lock integrity: passed.
- Eight changed TypeScript/TSX files passed TypeScript transpile syntax diagnostics.
- Full `npm run verify:static`: **passed (exit 0)** after synchronizing release pointers and restoring the root environment template.
- `node scripts/run-prebuild-checks.mjs --dry-run`: **512 checks discovered**, dry-run only; no full prebuild execution is claimed.
- Release hygiene: **17/17**; documentation hygiene: passed; dependency lock integrity: passed; migration inventory: **254 files** synchronized (125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 126 REVIEW_REQUIRED).
- Workspace Node is 22.16.0; project requires Node `^24.15.0` (minimum supported patch Node 24.15.0). No dependency-backed typecheck, lint or Next.js production build was performed in this workspace.

## Release boundary

No SQL migration was added or applied. No Supabase database, GitHub branch, Vercel deployment or secret state was mutated. RUN529 remains the accepted source of truth. RUN547 is a review candidate only. Production remains **NOT APPROVED** pending supported Node 24 dependency-backed checks, deployment build, Testnet and two-account/device acceptance.
