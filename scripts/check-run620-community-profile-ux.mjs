#!/usr/bin/env node
import { readFileSync } from "node:fs"
import { join } from "node:path"
const root = process.cwd()
const hub = readFileSync(join(root, "components/ghc/premium-community-hub.tsx"), "utf8")
const profile = readFileSync(join(root, "components/ghc/profile-screen.tsx"), "utf8")
const card = readFileSync(join(root, "components/ghc/profile-components.tsx"), "utf8")
const postCard = readFileSync(join(root, "components/ghc/enhanced-post-card.tsx"), "utf8")
const checks = [
  ["Community mobile cover is reduced to a compact 96px height", /h-24 overflow-hidden[\s\S]*?sm:h-36/.test(hub)],
  ["Community navigation exposes Posts, Chat, Members and About as primary destinations", /PRIMARY_HUB_TAB_IDS: CommunityHubTab\[\] = \["board", "chat", "members", "about"\]/.test(hub)],
  ["Secondary destinations are grouped in an accessible More menu", /aria-haspopup="menu"[\s\S]*?More community sections[\s\S]*?role="menuitem"/.test(hub)],
  ["Manage remains hidden unless the verified role is moderator-level", /item.id !== "mod" \|\| isMod/.test(hub)],
  ["Unread attention is in the scrollable content, not duplicated in the fixed header", hub.indexOf("New activity in your community") > hub.indexOf('aria-label={`${community.name} community content`}') && !/Board · \{community.boardUnread\} new/.test(hub)],
  ["Board and Chat unread counts remain attached to their primary destinations", /item.id === "board" \? Number\(community.boardUnread/.test(hub) && /item.id === "chat" \? Number\(community.chatUnread/.test(hub)],
  ["Profile timeline cards use the durable multi-reaction handler", /onReact=\{\(postId, reaction\) => feed\.reactToPost\(postId, reaction\)\}/.test(profile)],
  ["Profile cards forward durable reactions to the shared EnhancedPostCard", /<EnhancedPostCard[\s\S]*?onReact=\{onReact\}/.test(card)],
  ["Profile cards open the full post detail when the card body is activated", /onOpenPost=\{onOpenPost\}/.test(card) && /onOpenPost=\{\(postId\) =>/.test(profile)],
  ["Profile comment/share/insights actions use the app-level replay-safe post request bridge", (profile.match(/ghc:open-post-request/g) || []).length >= 4 && !/ghc:open-post"/.test(profile)],
  ["Like action displays the Like count rather than the sum of all reactions", /likeCount=\{visibleLikeCount\}/.test(postCard)],
  ["Share totals are surfaced when a durable share count exists", /visibleShareCount > 0[\s\S]*?shares/.test(postCard)],
  ["Community member directory exposes profile navigation for other members", hub.includes("View profile") && hub.includes('ghc:open-profile')],
  ["Community member directory starts DMs through the authenticated app chat bridge", hub.includes("ghc:start-chat") && hub.includes("userPhoto: m.photo || \"\"")],
  ["Community Members-policy chat explanation matches automatic membership sync", /active community members automatically get access when the chat is set to Members/.test(hub) && /Members-policy chat access is synchronized/.test(hub)],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`RUN620 Community/Profile UX: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
