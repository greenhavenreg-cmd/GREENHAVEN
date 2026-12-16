#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const route = read("app/api/community-statistics/route.ts")
const sql = read("supabase/migrations/20261212190000_run701_platform_and_community_membership_statistics.sql")
const feed = read("components/ghc/enhanced-feed-screen.tsx")
const card = read("components/ghc/platform-growth-card.tsx")
const hub = read("components/ghc/premium-community-hub.tsx")
const community = read("components/ghc/community-membership-history.tsx")
const checks = [
  ["statistics endpoint requires authenticated user", /resolveAuthenticatedUser\(request\.headers\)/.test(route)],
  ["statistics endpoint is private and uncached", /private, no-store/.test(route)],
  ["statistics endpoint validates date ranges and community identifier", /INVALID_DATE_RANGE/.test(route) && /INVALID_COMMUNITY_ID/.test(route)],
  ["statistics API only calls server-side aggregate RPC", /supabaseRpc<Record<string, unknown>>\("gh_membership_statistics"/.test(route)],
  ["platform statistics use canonical profile creation timestamps", /FROM public\.gh_user_profiles/.test(sql) && /gh_user_profiles\.created_at/.test(sql)],
  ["community statistics count only active memberships by joined timestamp", /FROM public\.gh_community_members\s+WHERE community_id = p_community_id AND status = 'active'/s.test(sql) && /gh_community_members\.joined_at/.test(sql)],
  ["aggregate RPC exposes counts and earliest/latest dates without identities", /firstJoinedAt/.test(sql) && /lastJoinedAt/.test(sql) && !/jsonb_build_object\([^;]*gh_user_id/s.test(sql)],
  ["aggregate RPC execution is service-role-only", /REVOKE ALL ON FUNCTION public\.gh_membership_statistics[\s\S]*GRANT EXECUTE ON FUNCTION public\.gh_membership_statistics[\s\S]*TO service_role/.test(sql)],
  ["Feed includes the rotating network growth card", /<PlatformGrowthCard\s*\/>/.test(feed) && /setInterval\(\(\) => setSlide/.test(card)],
  ["community hub includes historical membership ranges and first/latest join dates", /<CommunityMembershipHistory communityId=\{community\.id\}/.test(hub) && /First member/.test(community) && /Latest join/.test(community)],
]
let failed = 0
for (const [label, pass] of checks) { console.log(`${pass ? "PASS" : "FAIL"} ${label}`); if (!pass) failed++ }
console.log(`RUN701 membership statistics: ${checks.length - failed}/${checks.length} passed`)
assert.equal(failed, 0)
