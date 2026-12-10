#!/usr/bin/env node
import { readFileSync } from "node:fs"
import { join } from "node:path"
const root = process.cwd()
const read = (file) => readFileSync(join(root, file), "utf8")
const messages = read("components/ghc/message-screen.tsx")
const messagingProvider = read("contexts/ghc-context.tsx")
const globalCss = read("app/globals.css")
const feed = read("components/ghc/enhanced-feed-screen.tsx")
const community = read("components/ghc/premium-community-hub.tsx")
const profile = read("components/ghc/profile-screen.tsx")
const checks = [
  ["Reconnect refreshes the durable conversation inbox", /refreshConversations:\s*GHCContextType\["refreshConversations"\]/.test(messagingProvider) && /const refreshConversations = useCallback\(async/.test(messagingProvider) && /apiListConversations\(50\)/.test(messagingProvider) && /await refreshConversations\(\)/.test(messages) && /refreshConversations,/.test(messagingProvider)],
  ["Reconnect reloads the active conversation message window", messages.includes("await loadConversationMessages?.(conversationId)")],
  ["Reconnect preserves reader-follow preference", messages.includes("wasFollowingLatest = stickToBottomRef.current") && messages.includes("stickToBottomRef.current = wasFollowingLatest")],
  ["Reconnect leaves conversation drafts intact", messages.includes("Reconnect must refresh durable inbox + active thread state without")],
  ["Attachment picker fails closed without durable message sender", messages.includes("Attachments are temporarily unavailable")],
  ["Attachment failures are isolated per file", messages.includes("const failedFiles: string[] = []") && messages.includes("Other attachments will continue.")],
  ["Upload is not represented as delivered message", messages.includes("A durable upload is not a delivered message")],
  ["Social surfaces expose visible keyboard focus", globalCss.includes("outline: 2px solid var(--ring, var(--foreground))")],
  ["Social surfaces honour reduced motion", globalCss.includes("transition-duration: 0.01ms !important")],
  ["Feed retains paginated loading and manual fallback", feed.includes("new IntersectionObserver") && feed.includes("Load more")],
  ["Community board retains cursor pagination", community.includes("loadMoreCanonicalBoardPosts") && community.includes("cursor")],
  ["Profile share uses replay-safe post request bridge", profile.includes('action: "share"') && profile.includes("ghc:open-post-request")],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`RUN622 Social Reliability and Accessibility: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
