#!/usr/bin/env node
/** RUN573: complete, bounded and stable pagination for engagement identity rosters. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const migration = read("supabase/migrations/20261203100001_run573_engagement_roster_pagination.sql")
const sheet = read("components/ghc/engagement-roster-sheet.tsx")
const client = read("lib/social/client.ts")
const routes = [
  read("app/api/social/posts/[id]/reactions/list/route.ts"),
  read("app/api/social/posts/[id]/curation/list/route.ts"),
  read("app/api/social/posts/[id]/viewers/route.ts"),
]
const canonical = read("supabase/GREENHAVEN-CANONICAL-SUPABASE-INSTALL.sql")
const checks = [
  ["all three roster RPCs accept bounded offsets", (migration.match(/p_offset integer DEFAULT 0/g) || []).length === 3],
  ["all three roster RPCs apply offset to bounded SQL queries", (migration.match(/LIMIT v_limit OFFSET v_offset/g) || []).length === 3],
  ["roster SQL has deterministic secondary ordering", migration.includes("r.user_id ASC") && migration.includes("v.user_id ASC") && migration.includes("e.actor_id ASC")],
  ["roster SECURITY DEFINER functions pin search_path", (migration.match(/SET search_path = pg_catalog, public, pg_temp/g) || []).length === 3],
  ["old RPC signatures are dropped before paginated signatures are installed", migration.includes("DROP FUNCTION IF EXISTS public.gh_list_post_reactions(text, text, text, integer)") && migration.includes("DROP FUNCTION IF EXISTS public.gh_list_post_votes(text, text, text, integer)") && migration.includes("DROP FUNCTION IF EXISTS public.gh_list_post_viewers(text, text, integer)")],
  ["only service_role can execute paginated roster RPCs", (migration.match(/TO service_role/g) || []).length === 3 && (migration.match(/FROM PUBLIC, anon, authenticated/g) || []).length === 3],
  ["all roster routes request one extra row and return hasMore", routes.every((route) => route.includes("p_limit: limit + 1") && route.includes("hasMore:") && route.includes("nextOffset:"))],
  ["all roster routes cap page size and offset", routes.every((route) => route.includes("Math.min(50") && route.includes("Math.min(100000"))],
  ["reaction roster validates post ID before RPC", routes[0].includes("/^[a-zA-Z0-9_-]{1,128}$/")],
  ["client helpers pass offsets and expose pagination metadata", client.includes("offset: String(offset)") && client.includes("hasMore: boolean; nextOffset: number")],
  ["roster sheet exposes load more and appends without duplicate identities", sheet.includes('"Load more"') && sheet.includes("current.some((existing) => existing.userId === u.userId)")],
  ["incremental loading preserves the already loaded roster", sheet.includes("loading && users.length === 0")],
  ["canonical SQL installer includes exact RUN573 migration", canonical.includes("SOURCE RUN573: 20261203100001_run573_engagement_roster_pagination.sql") && canonical.includes("p_offset integer DEFAULT 0")],
]
for (const [label, ok] of checks) { assert.ok(ok, label); console.log(`PASS ${label}`) }
console.log(`RUN573 engagement roster pagination: ${checks.length}/${checks.length} passed`)
