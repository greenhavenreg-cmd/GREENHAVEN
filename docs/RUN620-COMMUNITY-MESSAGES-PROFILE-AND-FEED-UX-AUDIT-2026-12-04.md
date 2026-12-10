# RUN620 — Community, Messages, Profile and Feed UX Audit

Date: 2026-12-04  
Base: RUN619 (`0.338.236`)  
Scope: Community detail header/navigation, Messages inbox structure, Profile timeline post actions, shared Feed/Profile post-card wiring.  
Release status: **SOURCE GATE ONLY — NOT PRODUCTION APPROVED**.

## Evidence from the supplied 52.6-second preview

The recording shows the Community detail header/identity and tab region, the Messages inbox search/filter header, and the Profile tabs and first timeline cards. It does not show all scroll states, menus, modal states, post interactions, or breakpoints; those are not treated as visually verified.

## Confirmed source findings

1. `PremiumCommunityHub` used a 128px mobile cover, a fixed non-shrinking header, a tags/action row, duplicated unread indicators plus an attention card, and a nine-destination wrapping tab strip. This can consume a large fraction of a short mobile viewport before community content appears.
2. The Community navigation mixed core destinations and secondary destinations at the same hierarchy level. Secondary sections and role-gated management are better grouped under More.
3. Messages has seven filters (All, DMs, Groups, Unread, Requests, Communities, Archived). It is functional and horizontally scrollable, but needs a future information-architecture pass as conversation volume grows. This pass did not change message filtering semantics.
4. Profile `OwnPostCard` correctly reuses `EnhancedPostCard`, but the Profile wrapper omitted `onReact` and `onOpenPost`. The shared card could show a reaction tray without a durable callback, and tapping the post body did not open the full post. This pass wires `feed.reactToPost` and the canonical `onOpenPost` path.
5. Profile comment/share/insights and saved-post-list navigation dispatched `ghc:open-post` directly after a tab change. The app already has a replay-safe `ghc:open-post-request` bridge for cases where Feed is unmounted; Profile was bypassing that bridge, risking lost actions. This pass routes these actions through the app-level bridge.
6. The shared post action bar displayed `socialLikeTotal` (all reaction types) beside the Like button, while the engagement summary separately displayed actual Likes and total Reactions. This conflated two metrics. The Like control now uses `visibleLikeCount`, the reaction summary retains the aggregate, and nonzero share totals are surfaced.
7. Community UI source contained an obsolete comment claiming all members must explicitly join chat. RUN616 migration now synchronizes active Community membership to Members-policy chat; Approval-policy remains owner-reviewed. The comment is corrected without changing access control.
8. The shared post action bar combines social Like, a specialised quality/curation control, Comment, Save and Share. The underlying GHC safeguards remain intact; a future design pass should visually separate everyday social actions from quality curation without changing vote or ledger semantics.
9. CSS contains repeated global and component-scoped scroll declarations. `scroll-behavior: auto` affects scripted scrolling, not native finger momentum. It must not be blamed for all perceived scroll jank. Further profiling should measure nested scroll ownership, long-list rendering, layout shifts, media decoding and event-handler work on real Pi Browser/Android devices.

## RUN620 source changes

- Reduced Community cover to 96px on mobile and 144px at `sm` and above.
- Replaced the wrapping nine-tab row with four primary destinations (Posts, Chat, Members, About) and a role-aware More menu for Announcements, Discussion, Events, Resources and Manage.
- Moved unread attention out of the fixed header into the scrollable content; unread counts now appear on Posts and Chat.
- Wired Profile timeline multi-reactions to the same `feed.reactToPost` server-authoritative action used by Home.
- Wired Profile post-body activation to the shared full-post opener and moved comment/share/insights/saved-post navigation onto the app-level replay-safe `ghc:open-post-request` bridge.
- Corrected post metric semantics: Like displays the Like count, Reactions displays the aggregate, and nonzero share totals are visible.
- Corrected the Community Chat membership comment to reflect RUN616 Members-policy synchronization and Approval-policy review.
- Added `check-run620-community-profile-ux.mjs` to `prebuild:checks` and `verify:static` and updated superseded visual assertions.

## Research-derived product standards

- Android adaptive navigation: use a small number of top-level destinations, tabs for sibling views, and overflow menus for secondary actions. On larger screens adapt navigation rather than stretching a compact-phone layout. Source: Android Developers, Layouts and navigation patterns.
- Apple tab bars: use tabs for top-level navigation, not actions; avoid excessive/overflow tabs and use a sidebar or adaptive navigation when information architecture grows.
- WhatsApp Communities: separate broadcast announcements from topic-group conversation, support events/polls/files and granular admin controls.
- Discord: default channels and onboarding questions help new members understand the space; category/channel permissions and clear channel names reduce confusion.
- Facebook Groups: centralised admin home, pending-content queues, member moderation, featured updates and moderation assistance reduce operator friction.
- Accessibility: WCAG 2.2 AA sets a 24×24 CSS-pixel minimum target with exceptions; 44px targets remain a strong touch-first design target. Keyboard operation, focus visibility and visible focus must be tested.

## Remaining audit / release work

- Full API/RPC and database policy audit across every route used by Community, Messaging, Profile and Feed.
- Confirm real-time delivery, reconnect, deduplication, read receipts, pagination, retry and offline reconciliation under race conditions.
- No end-to-end encryption implementation was identified in the inspected messaging client/API source. Do not market GreenHaven Messages as E2EE. If E2EE is a product requirement, design a reviewed protocol and key lifecycle (identity verification, multi-device, recovery, backups, group membership changes and forward secrecy) before implementation.
- Group voice/video calling was not evidenced in the inspected thread controls; direct-call support exists, but group-call capability needs a separate product/technical decision and runtime acceptance.
- Post-card hierarchy should be harmonised across Feed, Profile and Community without duplicate counts or conflicting affordances; the Profile action/deep-link and Like/Reactions count defects found in this pass have been corrected.
- Profile and Community tab patterns need adaptive desktop/tablet behavior and clear keyboard focus management.
- Measure actual Android/Pi Browser scroll performance, including nested containers and long lists; do not infer native scroll performance from `scroll-behavior` CSS alone.
- Run all 580+ prebuild checks, TypeScript, lint and full Next production build under Node 24.15.0; apply and verify required Testnet migrations with operator receipt before any production approval.

## Release boundary

No database migration was added or applied. No live Testnet or Mainnet operation was performed. No deployment or runtime certification is claimed. Production remains **NOT APPROVED** pending operator Testnet receipt, migration application/verification and supported Node 24 runtime build.
