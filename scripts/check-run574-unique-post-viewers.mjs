#!/usr/bin/env node
/** RUN574: distinguish unique post viewers from repeat view events on every card surface. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const migration = read("supabase/migrations/20261203110001_run574_unique_post_viewers.sql")
const card = read("components/ghc/enhanced-post-card.tsx")
const postTypes = read("lib/ghc-types.ts")
const mapper = read("lib/social/map-remote-feed-posts.ts")
const profile = read("app/api/social/profile/[userId]/posts/route.ts")
const community = read("app/api/communities/[id]/posts/route.ts")
const canonical = read("supabase/GREENHAVEN-CANONICAL-SUPABASE-INSTALL.sql")
const checks = [
  ["feed read model exposes distinct non-author viewer accounts", migration.includes('AS "uniqueViewerCount"') && migration.includes("COUNT(DISTINCT e.actor_id)") && migration.includes("e.actor_id IS DISTINCT FROM p.author_id")],
  ["batch unique-viewer RPC is bounded to 100 post IDs", migration.includes("cardinality(v_ids) > 100")],
  ["batch viewer count includes view and qualified-view events only", migration.includes("e.event_type IN ('view', 'qualified_view')") && migration.includes("e.content_kind = 'post'") && migration.includes("LEFT JOIN public.gh_content_events e")],
  ["batch viewer count excludes deleted posts and authors", migration.includes("p.deleted_at IS NULL") && migration.includes("e.actor_id IS DISTINCT FROM p.author_id")],
  ["batch RPC is service-role only", migration.includes("REVOKE ALL ON FUNCTION public.gh_post_unique_viewer_counts(text[]) FROM PUBLIC, anon, authenticated") && migration.includes("GRANT EXECUTE ON FUNCTION public.gh_post_unique_viewer_counts(text[]) TO service_role")],
  ["post type and remote mapper preserve unique viewer count", postTypes.includes("uniqueViewerCount?: number") && mapper.includes("p.uniqueViewerCount")],
  ["feed/profile/community cards display unique accounts when available", card.includes('viewerCountLabel = uniqueViewerCount == null ? "views" : "viewers"') && card.includes("{displayedViewerCount.toLocaleString()} {viewerCountLabel}") && profile.includes('socialRpc("gh_post_unique_viewer_counts"') && community.includes('socialRpc("gh_post_unique_viewer_counts"')],
  ["legacy view-event totals remain available for analytics", migration.includes('AS "viewCount"') && migration.includes('AS "qualifiedViewCount"')],
  ["canonical SQL installer includes exact RUN574 migration", canonical.includes("SOURCE RUN574: 20261203110001_run574_unique_post_viewers.sql") && canonical.includes("gh_post_unique_viewer_counts")],
]
for (const [label, ok] of checks) { assert.ok(ok, label); console.log(`PASS ${label}`) }
console.log(`RUN574 unique post viewers: ${checks.length}/${checks.length} passed`)
