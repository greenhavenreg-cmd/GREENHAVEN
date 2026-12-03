# RUN572 — Post views, reactions and curator rosters

## Scope

Audited the RUN571 source baseline across the canonical feed RPC, feed API adapters, post-card UI, roster API routes, roster client, roster sheet, and Supabase roster/visibility migrations.

## Findings and surgical fixes

1. **Post-card view count was not reliably populated.** The active `gh_post_list_feed_v3` payload omitted `gh_posts.view_count` (and `qualified_view_count`), while the compact card read `post.engagement.views`. The separate insights endpoint was only fetched after opening the analytics sheet, so the feed card had no authoritative view count on first render.
   - Added additive migration `20261203090001_gh_post_feed_view_counts.sql` to return `viewCount` and `qualifiedViewCount` from the persisted post row.
   - Preserved the count in feed engagement hydration.
   - Added one bounded batch read for profile and community timelines, whose separate RPCs also omitted view counters.
   - Moved the legacy `/api/social/posts` GET alias onto the same canonical v3 feed read model.

2. **Roster access existed but was undiscoverable.** Likes and reactions did not have explicit roster affordances on the card; curator rosters depended on long-press/context-menu behavior; viewer rosters had no visible card entry point.
   - Added explicit Likes and Reactions list actions and an always-visible view total to the engagement row. The roster sheet remains mounted for read-only profile cards too.
   - Added owner-only Viewers and Curators actions. Curators opens a combined upvote/downvote roster, with the selected curation choice shown per account.
   - Kept roster fetching on demand; no per-card N+1 roster fetch was introduced.

3. **All-reactions filter was silently converted to likes.** The client correctly sent an explicit empty `reaction` filter to request every reaction type, but the API route used `|| "like"`, collapsing an empty string back to likes.
   - Distinguished an omitted reaction filter (legacy default: likes) from an explicit empty filter (all reaction types).

4. **Reaction roster visibility did not match canonical visibility.** The old roster RPC manually handled public/follower visibility but omitted mutual-follow and community membership rules.
   - Replaced the manual check with `gh_post_viewer_can_read`, so the roster follows the same visibility, block, mutual-follow and community-membership contract as the post itself.

## Privacy and authority

- Likes/reactions remain visible only to authenticated users who can read the post, with the canonical block and visibility guard.
- Viewers and curation voter identities remain owner-only.
- Viewer identities remain sourced from server-recorded `gh_content_events`; the post author is excluded.
- Curator identities remain sourced from durable `gh_post_curations` rows.
- No client-supplied user identity, direct table access, GHC issuance, reward calculation or curation-write behavior was changed.

## Validation

- RUN572 targeted contract: **14/14 passed**.
- RUN571 PIN-entry regression: **12/12 passed**.
- Post/curation production checks: **12/12 passed**.
- RUN473 post/curation audit: **passed**.
- Phase 2 reaction aggregate bounds: **8/8 passed**.
- Migration inventory and source-manifest synchronization: **256/256 passed**.

A full Next.js build/typecheck was not run because this source archive does not contain `node_modules`. No Supabase project was contacted and no migration was applied. The new migration is classified **REVIEW_REQUIRED**; reconcile the target migration history and validate on disposable PostgreSQL/Testnet before applying. This archive contains the code and migration changes only; it is not a GitHub push or Vercel deployment.
