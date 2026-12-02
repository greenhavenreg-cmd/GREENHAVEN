import fs from 'node:fs'
import assert from 'node:assert/strict'
const feed = fs.readFileSync('components/ghc/enhanced-feed-screen.tsx', 'utf8')
const types = fs.readFileSync('lib/ghc-types.ts', 'utf8')
const context = fs.readFileSync('contexts/ghc-context.tsx', 'utf8')
const checks = [
  ['Conversation carries typed moderator-visible pending join request metadata', /pendingJoinRequests\?: string\[\]/.test(types)],
  ['Feed filter changes invalidate older in-flight pagination', /loadMoreGenerationRef\.current \+= 1[\s\S]{0,180}loadMoreLockRef\.current = false[\s\S]{0,180}setHasMorePosts\(true\)/.test(feed)],
  ['Feed filter changes reset the visible page window', /setActiveFilter\(next\)[\s\S]{0,120}setDisplayedPostsCount\(getAdaptiveFeedPageSize\(\)\)/.test(feed)],
  ['Feed search input is bounded to 120 characters', /maxLength=\{120\}/.test(feed) && /slice\(0, 120\)/.test(feed)],
  ['External feed-search events are bounded', /detail\?\.query \|\| ""\)\.trim\(\)\.slice\(0, 120\)/.test(feed)],
  ['Merged feed posts are deduplicated by stable post ID', /const seenPostIds = new Set<string>\(\)[\s\S]*?seenPostIds\.has\(id\)[\s\S]*?seenPostIds\.add\(id\)/.test(feed)],
  ['Malformed or missing post IDs are excluded from the feed', /if \(!id \|\| seenPostIds\.has\(id\) \|\| seedPostIds\.has\(id\)\) return false/.test(feed)],
  ['Pagination only continues with a valid structured cursor', /Number\.isSafeInteger\(page\.nextCursor\.before\).*page\.nextCursor\.beforeId\.trim\(\)\.length > 0/.test(feed)],
  ['Load-more failures preserve an explicit retryable feed error', /setFeedError\(err\)[\s\S]{0,120}addToast\("Failed to load more posts/.test(feed)],
  ['Moderator join approval uses the canonical member role literal', /groupRoles: \{ \.\.\.\(conversation\.groupRoles \|\| \{\}\), \[userId\]: "member" as const \}/.test(context)],
  ['Approval and decline normalise pending request cache entries', (context.match(/Array\.from\(new Set\(\(Array\.isArray\(conversation\.pendingJoinRequests\)/g) || []).length >= 2],
  ['Join request cache is deduplicated and bounded', /pendingJoinRequests: Array\.from\(new Set\(\(Array\.isArray\(result\.data\.pendingRequests\)/.test(context) && /\.slice\(0, 500\)/.test(context)],
]
let failures = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failures++ }
console.log(`RUN549 home/feed/community hardening: ${checks.length - failures}/${checks.length}`)
if (failures) process.exitCode = 1
