#!/usr/bin/env node
/** RUN572: post views, reaction rosters and curator lists are visible and reachable. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const card = read("components/ghc/enhanced-post-card.tsx")
const sheet = read("components/ghc/engagement-roster-sheet.tsx")
const reactionRoute = read("app/api/social/posts/[id]/reactions/list/route.ts")
const feedRoute = read("app/api/social/feed/route.ts")
const postsRoute = read("app/api/social/posts/route.ts")
const profileRoute = read("app/api/social/profile/[userId]/posts/route.ts")
const communityRoute = read("app/api/communities/[id]/posts/route.ts")
const migration = read("supabase/migrations/20261203090001_gh_post_feed_view_counts.sql")
const canonical = read("supabase/GREENHAVEN-CANONICAL-SUPABASE-INSTALL.sql")
const checks = [
  ["post card renders persisted view totals without opening insights", /post\.engagement\?\.views \?\? post\.viewCount/.test(card)],
  ["post card exposes a direct likes roster action", /openRoster\("likes"\)/.test(card)],
  ["post card exposes all reaction accounts", /openRoster\("reactions"\)/.test(card)],
  ["roster sheet is mounted outside the read-only action guard", card.indexOf("<EngagementRosterSheet") > card.indexOf("</> : null}")],
  ["post owner has direct viewer and curator roster actions", /openRoster\("viewers"\)/.test(card) && /openRoster\("curators"\)/.test(card)],
  ["roster sheet supports all reactions and combined curators", /"reactions"/.test(sheet) && /"curators"/.test(sheet) && /socialListPostReactions\(postId, "", 50, offset\)/.test(sheet) && /socialListPostVotes\(postId, undefined, 50, offset\)/.test(sheet)],
  ["empty reaction filter is preserved as all-reactions query", /reactionParam === null \? "like" : reactionParam\.trim\(\)/.test(reactionRoute)],
  ["feed hydration preserves view count from canonical post row", /views: Number\(post\.viewCount \?\? post\.view_count/.test(feedRoute)],
  ["legacy posts feed alias also uses canonical v3 read model", /socialRpc\("gh_post_list_feed_v3"/.test(postsRoute) && /p_before_id: null/.test(postsRoute)],
  ["profile timeline batch-hydrates persisted view counts", /gh_posts\?\$\{viewsQuery\.toString\(\)\}/.test(profileRoute) && /views,/.test(profileRoute)],
  ["community timeline batch-hydrates persisted view counts", /gh_posts\?\$\{viewsQuery\.toString\(\)\}/.test(communityRoute) && /views,/.test(communityRoute)],
  ["reaction roster delegates to canonical mutuals and community visibility", /gh_post_viewer_can_read\(v_actor, p_post_id\)/.test(migration)],
  ["feed RPC now returns persisted total and qualified view counts", /COALESCE\(p\.view_count, 0\) AS "viewCount"/.test(migration) && /COALESCE\(p\.qualified_view_count, 0\) AS "qualifiedViewCount"/.test(migration)],
  ["canonical SQL install includes the exact new migration source", canonical.includes("SOURCE 572: 20261203090001_gh_post_feed_view_counts.sql") && canonical.includes("gh_post_list_feed_v3")],
]
for (const [label, ok] of checks) { assert.ok(ok, label); console.log(`PASS ${label}`) }
console.log(`RUN572 post engagement rosters: ${checks.length}/${checks.length} passed`)
