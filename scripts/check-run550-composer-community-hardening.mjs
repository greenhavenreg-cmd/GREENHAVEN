import fs from 'node:fs'

const composer = fs.readFileSync('components/ghc/unified-compose.tsx', 'utf8')
const features = fs.readFileSync('components/ghc/community-features-ui.tsx', 'utf8')
const truth = fs.readFileSync('docs/PROJECT_TRUTH.md', 'utf8')
const checks = [
  ['composer uses one shared dialog focus and scroll lifecycle', composer.includes('useDialogA11y<HTMLDivElement>') && !composer.includes('a11y.createFocusTrap(') && !/document\.body\.style\.overflow\s*=\s*"hidden"/.test(composer)],
  ['community compose targets use canonical trimmed community IDs', /const id = String\(community\.communityId \|\| conversation\.id \|\| ""\)\.trim\(\)/.test(composer)],
  ['community compose targets are deduplicated by ID', /const byId = new Map<string, \{ id: string; name: string \}>\(\)/.test(composer) && /byId\.has\(id\)/.test(composer)],
  ['publishing fails closed when a selected community is no longer available', /selectedCommunityId && !communityOptions\.some\(\(community\) => community\.id === selectedCommunityId\)/.test(composer)],
  ['composer blocks photo attachment controls at the configured limit and while busy', /disabled=\{isPublishing \|\| Boolean\(uploadProgress\) \|\| \(mode === "post" && selectedImages\.length >= COMPOSE_LIMITS\.maxImagesPerPost\)\}/.test(composer)],
  ['composer blocks video and document controls while busy or already occupied', /disabled=\{isPublishing \|\| Boolean\(uploadProgress\) \|\| Boolean\(selectedVideo\)\}/.test(composer) && /disabled=\{isPublishing \|\| Boolean\(uploadProgress\) \|\| Boolean\(selectedDoc\)\}/.test(composer)],
  ['composer media controls expose explicit accessible names', composer.includes('aria-label="Add photos"') && composer.includes('aria-label="Add video"') && composer.includes('aria-label="Add document"')],
  ['pasted images respect the remaining attachment limit', composer.includes('const remaining = Math.max(0, COMPOSE_LIMITS.maxImagesPerPost - selectedImages.length)') && composer.includes('if (remaining === 0)')],
  ['composer character count is announced accessibly', /id="post-character-count"[^>]*aria-live="polite"/.test(composer)],
  ['composer rejects non-durable media before publish', composer.includes('selectedImages.filter((u) => !isDurableMediaUrl(u))') && composer.includes('!isDurableMediaUrl(selectedVideo)') && composer.includes('!isDurableMediaUrl(selectedDoc)')],
  ['poll choices are trimmed, deduplicated and bounded', /seenOptionIds = new Set<string>\(\)/.test(features) && /seenOptionIds\.has\(id\)/.test(features) && /\.slice\(0, 20\)/.test(features)],
  ['unknown poll states fail closed', /\["active", "closed", "draft", "archived"\]\.includes\(rawStatus\)/.test(features) && /: "unavailable"/.test(features)],
  ['event RSVP state follows refreshed server props', /setRsvpStatus\(event\.rsvpStatus === "going" \|\| event\.rsvpStatus === "maybe" \|\| event\.rsvpStatus === "declined" \? event\.rsvpStatus : null\)[\s\S]*?\[event\.id, event\.rsvpStatus\]/.test(features)],
  ['event RSVP failures are caught and presented to the member', /catch \{\s*setRsvpError\(true\)\s*\}/.test(features) && /Your RSVP was not saved/.test(features)],
  ['event RSVP exposes pressed state accessibly', /aria-pressed=\{rsvpStatus === option\.value\}/.test(features)],
  ['resource removal has a full touch target and contextual label', /gh-hit-44 flex h-11 min-w-11[\s\S]*?aria-label=\{removeArmed \? `Confirm remove resource/.test(features)],
  ['community guideline categories and priorities have safe fallbacks', /safeCategory = Object\.prototype\.hasOwnProperty\.call\(categoryIcons, guideline\.category\)/.test(features) && /safePriority = guideline\.priority === 1/.test(features)],
  ['canonical six-item navigation contract is documented', truth.includes('Feed · Ecosystem · Marketplace · Community · Messages · Profile')],
]
let failures = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (!ok) failures++
}
console.log(`RUN550 composer/community hardening: ${checks.length - failures}/${checks.length}`)
if (failures) process.exit(1)
