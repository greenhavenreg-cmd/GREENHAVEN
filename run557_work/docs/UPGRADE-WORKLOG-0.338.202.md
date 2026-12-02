# RUN549 — Home, Feed and Community Hardening

**Package:** `gh-connect@0.338.202`
**Baseline:** user-designated RUN547 archive, with RUN548 used as the immediately preceding working candidate for the deployment-reported repair.

This is a source-only verification scope; no remote environment was mutated. Required deployment runtime is Node.js 24.15.0 or newer within Node 24.

## Deployment repair
- Added `Conversation.pendingJoinRequests?: string[]` to the existing Community-capable conversation model. This is moderator-visible request metadata, not active membership and not Chat enrollment.
- Kept the canonical `groupRoles` role union; the approval update assigns the literal `member` role.
- Normalised, deduplicated and bounded pending request cache values during approval, decline and request-state updates.

## Home and Feed — ten implementation areas
1. Filter changes invalidate in-flight pagination generations.
2. Filter changes release the old load-more lock and reset the page window.
3. Filter changes restore the initial page size.
4. Feed search input is capped at 120 characters.
5. External feed-search events receive the same 120-character bound.
6. Merged feed sources are deduplicated by stable post ID.
7. Missing, malformed and duplicate post IDs are excluded before ranking.
8. Pagination only treats a non-empty string cursor as a next page.
9. Load-more failures retain an explicit retryable feed error instead of only emitting a toast.
10. Reset-all uses the canonical filter transition and clears the search query as well as preference filters.

## Community — cumulative production areas
The existing eight-area / 80-control Community audit remains in place: directory and discovery; membership and invitations; detail hub; board and announcements; Community Chat boundary; polls; events and resources; members and governance. This pass adds ten targeted membership/cache safeguards: typed pending-request metadata; canonical role literal; safe-array checks; string-only IDs; whitespace validation; duplicate removal; removal of decided IDs; bounded pending cache; server-first decision preservation; and regression coverage proving pending requests are not active members.

## Verification
- RUN549 focused contract: 12/12.
- RUN548 build-repair contract: 8/8.
- Existing Community and Discovery contracts updated for the new release version and the explicit pending-request cache normalisation.
- RUN547 Discovery/Community 52/52; RUN543 Community 26/26; RUN544 Community 37/37; RUN542 Community 14/14; RUN545 Messaging 37/37; RUN548 repair 8/8.
- Documentation hygiene passed; project-truth check 11/11; release hygiene 17/17; dependency lock integrity passed; migration inventory check passed (254 files).
- Prebuild dry-run discovered 514 checks; dry-run only.
- `npm run verify:static` was attempted but exceeded the local execution time limit before its final summary. Individual release and subsystem gates reached in the run passed after the metadata corrections; a complete green run is not claimed.
- TypeScript/TSX syntax transpilation passed for the three changed TS/TSX files. This is not a dependency-backed typecheck.
- Node 22.16.0 workspace does not satisfy the required Node 24 runtime; dependency-backed typecheck, lint and production build must be confirmed by Vercel/Node 24.
- No SQL migration, Supabase mutation, Git push or Vercel deployment performed. Production remains NOT APPROVED.
