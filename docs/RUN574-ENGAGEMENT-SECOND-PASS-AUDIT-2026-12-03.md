# RUN574 — Post engagement second-pass audit

## Scope

Second-pass audit against the RUN572 source baseline. Reviewed the canonical feed read model, feed/profile/community adapters, post card, roster client and sheet, reaction/vote/viewer API routes, durable content-event model, RPC permissions, migration inventory, and canonical SQL installer.

## Additional gaps found after RUN572

1. **Roster lists silently stopped after the first page.** The UI requested at most 50 rows and the RPCs capped results at 100. There was no continuation token or load-more action, so accounts beyond the first batch were undiscoverable.
2. **The card's “views” total was not a count of distinct people.** `gh_posts.view_count` is a deduplicated event count per actor/window, so one account can contribute more than one view over time. That is useful analytics, but it does not answer “how many accounts viewed this post.”
3. **The roster UI had weak incremental failure behavior.** Loading another page replaced the already loaded list with a spinner, and a failed page had no retry action.
4. **Reaction roster route validation was weaker than the sibling owner-only routes.** It only checked for a non-empty ID instead of enforcing the canonical bounded post-ID shape.

## Surgical fixes

### RUN573 — Complete roster pagination

- Added bounded `p_offset` support to the reactions, curation-vote, and post-viewer roster RPCs.
- Replaced the old RPC signatures and granted execution only to `service_role`.
- Added stable secondary ordering by user ID to prevent tie-order ambiguity between pages.
- API routes now cap each page at 50, request one look-ahead row, and return `hasMore` / `nextOffset`.
- Added post-ID validation to the reaction roster route and bounded integer parsing for limit/offset.
- Added a load-more action that appends unique account IDs without removing already loaded entries; failed page loads can be retried.
- Preserved the existing authorization contract: reaction identities require canonical post visibility; viewer and curator identities remain owner-only.

### RUN574 — Unique viewer counts

- Added `uniqueViewerCount`, defined as distinct non-author accounts with a recorded `view` or `qualified_view` event.
- Feed cards get the value directly from the canonical feed RPC.
- Profile and community timelines batch-hydrate counts with one service-role RPC per page, not one request per card.
- Cards display `N viewers` when the unique-account count is available. If that optional read is unavailable, the card truthfully falls back to the existing `N views` event count.
- Preserved `view_count` and `qualified_view_count` for the analytics/reward dashboard; those totals were not redefined.
- The batch count returns zero for posts with no viewer events, excludes the author, ignores deleted posts, and is bounded to 100 post IDs.

## Privacy and security retained

- No client-supplied actor identity is trusted; routes derive the actor from the authenticated session.
- Reactions are only listed to authenticated readers who pass `gh_post_viewer_can_read`.
- Viewer and curation voter identities remain author-only.
- Viewer identity data comes from server-recorded `gh_content_events`; curation identity data comes from durable curation rows.
- Roster and unique-count RPCs are service-role only; `SECURITY DEFINER` search paths are pinned.
- No reaction writes, curation writes, GHC issuance, reward calculations, or settlement behavior were changed.

## Validation

- RUN572 engagement roster contract: **14/14 passed**.
- RUN571 PIN-entry regression: **12/12 passed**.
- RUN573 roster pagination: **13/13 passed**.
- RUN574 unique viewer counts: **9/9 passed**.
- RUN473 post/curation audit: **passed**.
- Post/curation production checks: **12/12 passed**.
- Post engagement count hardening: **6/6 passed**.
- Post curation dashboard: **12/12 passed**.
- Social engagement hardening: **11/11 passed**.
- Migration inventory and canonical source metadata: **258/258 synchronized**.
- Prebuild command manifest: **544 checks discovered; dry-run only**.

## Operational limitations / release gate

- `node_modules` is absent from the source archive, and the available runtime is Node 22 while this project pins Node 24.15+. A full Next.js build and supported typecheck were therefore not completed. A global `tsc` invocation was attempted, but missing React/Next dependencies caused project-wide module/JSX type errors; it is not a valid build result.
- No PostgreSQL client or disposable database was available, so the new SQL migrations were source-reviewed and contract-checked but not executed against PostgreSQL.
- No Supabase project was contacted and no migration was applied. Both new migrations are classified `REVIEW_REQUIRED`; reconcile target migration history and validate on disposable PostgreSQL/Testnet before applying.
- No GitHub push or Vercel deployment was performed.
