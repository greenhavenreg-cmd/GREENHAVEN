import fs from 'node:fs'

const detail = fs.readFileSync('components/ghc/post-detail-sheet.tsx', 'utf8')
const feed = fs.readFileSync('components/ghc/enhanced-feed-screen.tsx', 'utf8')
const checks = [
  ['post detail exposes canonical like state and handler', /isLiked\s*=\s*false[\s\S]*onLike\?:\s*\(postId:\s*string\)/.test(detail)],
  ['post detail exposes canonical save state and handler', /isSaved\s*=\s*false[\s\S]*onSave\?:\s*\(postId:\s*string\)/.test(detail)],
  ['post detail has accessible like control', /aria-pressed=\{isLiked\}/.test(detail) && /ThumbsUp/.test(detail)],
  ['post detail has accessible save control', /aria-pressed=\{isSaved\}/.test(detail) && /aria-label=\{isSaved \? "Remove saved post"/.test(detail)],
  ['post detail routes comments and shares through shared handlers', /onComments\(post\.id\)/.test(detail) && /onShare\(post\.id\)/.test(detail)],
  ['post detail report submits reason and optional details', /ReportChooser[\s\S]*onSubmit=\{\(reason, _type, details\) => \{ void onReport\(post\.id, reason, details\) \}\}/.test(detail)],
  ['feed binds detail liked state to canonical liked post ids', /isLiked=\{Boolean\(selectedPostId && likedPosts\.includes\(selectedPostId\)\)\}/.test(feed)],
  ['feed binds detail saved state to canonical bookmarks', /isSaved=\{Boolean\(selectedPostId && bookmarkedPostIds\.includes\(selectedPostId\)\)\}/.test(feed)],
  ['feed detail uses canonical like and save handlers', /onLike=\{handleLike\}/.test(feed) && /onSave=\{handleSave\}/.test(feed)],
  ['feed detail reports through the detail-aware report domain', /onReport=\{\(postId, reason, details\) => reportContent\?\.\("post", postId, reason, details\)\}/.test(feed)],
  ['detail action controls meet 44px touch target baseline', (detail.match(/min-h-11/g) || []).length >= 4],
]
let failed = 0
for (const [label, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${label}`)
  if (!passed) failed++
}
console.log(`RUN624: ${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exitCode = 1
