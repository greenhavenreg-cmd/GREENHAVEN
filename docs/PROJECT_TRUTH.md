# Current project truth — 0.338.203 RUN550 (2026-12-02)

**Current status:** **NOT APPROVED**

**Current package candidate:** `gh-connect@0.338.203`  
**Current source version:** `0.338.203`  
**Authoritative user-supplied baseline:** RUN547 (`0.338.200`)  
**Working parent candidate:** RUN549 (`0.338.202`)

## RUN549 — Home, Feed and Community hardening

RUN549 repairs the reported Community join-request TypeScript error by adding typed `pendingJoinRequests` metadata to the Community-capable `Conversation` model. It keeps the active-member list and Chat participant boundary separate, assigns only canonical member role literals, and normalises/deduplicates/bounds moderator request-cache values.

Home/Feed improvements include invalidating stale pagination when filters change, releasing stale load locks, resetting the page window, bounding local and externally dispatched search to 120 characters, deduplicating merged post sources, rejecting malformed IDs, validating pagination cursors, surfacing retryable load-more errors and clearing search during Reset All.

The source migration inventory is not evidence of applied migrations. The cumulative Community production matrix remains eight areas × ten controls (80 controls): directory/discovery; membership/invitations; detail hub; board/announcements; Chat boundary; polls; events/resources; members/governance. RUN549 adds focused request-cache and membership typing safeguards without claiming those retained controls as newly implemented features.

**Verification:** RUN549 focused contract 12/12; RUN548 build-repair 8/8; RUN547 Discovery/Community 52/52; RUN543 Community 26/26; RUN544 Community 37/37; RUN545 Messaging 37/37; RUN542 Community experience 14/14. Documentation hygiene passed; project-truth check 11/11; release hygiene 17/17; dependency lock integrity passed; migration inventory synchronized (254 files). Prebuild dry-run discovered 514 checks (dry-run only). Full `npm run verify:static` was attempted but exceeded the local execution time limit before its final summary; a complete green run is not claimed. TypeScript/TSX syntax transpilation passed for the three changed TS/TSX files, not a dependency-backed typecheck.

**Runtime:** workspace Node 22.16.0; project requires Node 24.15.0 or later within Node 24. Dependency-backed TypeScript, lint, and Next.js production build remain outstanding. The project runtime requirement is `^24.15.0`.

**Release boundary:** no SQL migration, Supabase mutation, Git push, Vercel deployment or secret change. Production remains **NOT APPROVED**. This source-only verification does not establish a successful supported-runtime production build, live Testnet acceptance or device/two-account acceptance. RUN547 remains the accepted source archive; RUN549 and RUN550 are review candidates until explicitly accepted.

## RUN550 — Composer and Community hardening

RUN550 repairs the Pass 40 navigation truth mismatch by documenting the already-canonical six-item navigation contract; it does not change navigation IDs or order. The unified composer now relies on one dialog focus/scroll lifecycle, normalises and deduplicates Community targets, blocks stale Community targets at publish time, guards media controls during busy states, improves pasted-photo limit feedback and accessible media/character-count controls. Community feature surfaces now deduplicate and bound poll options, fail closed on unknown poll statuses, reconcile event RSVP state with refreshed server props, report RSVP failures, expose pressed state, improve resource touch targets and safely handle malformed guideline category/priority values.

**Verification:** Pass 40 feed reconciliation 12/12; RUN550 composer/Community hardening 18/18. The full prebuild suite is configured for 515 checks; only the focused checks listed here have been executed in this workspace so far. The full supported-runtime production build remains outstanding.

## Canonical navigation

The visible six-item bottom navigation remains: Home · Discover · Messages · Communities · Cart · Profile. Matches remains available as a secondary/deep-link tab; Wallet remains an overlay. The canonical IDs are maintained in `lib/navigation/destinations.ts` and are not duplicated as a second router.
