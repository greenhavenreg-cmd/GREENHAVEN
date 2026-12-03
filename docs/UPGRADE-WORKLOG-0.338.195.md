# RUN542 — Communities experience and performance refinement

**Package candidate:** `gh-connect@0.338.195`  
**Date:** 1 December 2026  
**Base:** RUN541 `0.338.194` review candidate  
**Scope:** Communities directory, community detail navigation, mobile layout and list rendering

## Implemented

- Reduced the Communities search control height and removed the verbose filter-panel description from the fixed header.
- Moved My Communities, Managed, Invitations and Discover out of the collapsible filter workspace into an always-visible, horizontally scrollable icon-led tab strip. The four destinations remain immediately discoverable on mobile.
- Added keyboard navigation for the directory tab strip (Left/Right, Home and End) while preserving tab semantics.
- Kept topic, access/privacy, attention and sort facets inside the existing explicitly expandable filter workspace; active filter summaries and clear-all behavior remain intact.
- Tightened the Community detail cover and space-tab rows to give Board, Chat, Members and other content more vertical room.
- Retained one native scroll owner for both directory and detail content, including the earlier RUN537 touch/momentum stability work. No nested scroll container or scripted scrolling was introduced.
- Kept community cards memoized and applied browser `content-visibility:auto` with an intrinsic size hint so offscreen cards in longer bounded result pages can defer rendering work.
- Preserved server-backed directory search, membership authority, invitation handling, role and moderation boundaries, account-scoped local hints, offline/error states and pagination.

## Calling scope and explicit boundary

RUN541 direct calls remain one-to-one and available from eligible direct conversations only. Community-wide group audio/video calling is **not** claimed by RUN542. It needs a dedicated group-call session and participant authorization model, an SFU media provider, bounded signaling fan-out, moderation/host controls, participant limits, and TURN/SFU operational configuration. Reusing the current two-party call schema for a group would weaken authorization and media reliability. No group-call controls are displayed until that complete path exists. The RUN541 TURN prerequisite also remains unchanged.

## Verification

- `node scripts/check-run542-community-experience.mjs` — **14/14 passed**.
- RUN537 scroll stability — **9/9**; RUN427 directory — **11/11**; RUN429 durable invitations — **17/17**; RUN479 role truth — **10/10**; RUN493 mute truth — **6/6**; Priority 9 community action resilience — **9/9**.
- Phase D community completion — **11/11**; Phase D privacy policy — **10/10**; Phase 3 poll accessibility — **10/10**; Phase 4 community completion — **21/21**; Community global standard — **11/11**; independent marketplace/community audit — **42/42**; Priority 7 community transformation — **13/13**; Priority 7 discovery — **13/13**.
- Documentation hygiene, dependency-lock integrity, project-truth consistency and release hygiene all passed. Prebuild dry-run discovered **507 checks** (dry-run only).
- Full static suite, dependency-backed TypeScript/Next.js build, and Android/Pi Browser visual/touch acceptance remain outstanding in this extracted workspace (Node 22.16.0; project requires Node 24.15.0; dependencies are not installed).
- No Supabase migration was added or applied. No Git push, Vercel deployment, environment-secret mutation or remote database operation was performed.

This is a generated review candidate. It does not replace the user-designated RUN529 source of truth unless accepted.
