import fs from 'node:fs'

const labels = fs.readFileSync('lib/community/role-labels.ts', 'utf8')
const screen = fs.readFileSync('components/ghc/communities-screen.tsx', 'utf8')
const card = fs.readFileSync('components/ghc/group-card.tsx', 'utf8')
const discovery = fs.readFileSync('components/ghc/discovery-grid-screen.tsx', 'utf8')

// Keep these checks structural rather than tied to incidental whitespace. The
// directory must normalize untrusted persisted roles and preserve creator-owner
// precedence; discovery preferences must use stable callback dependencies.
const validRoleType = /export\s+type\s+CommunityRoleLabel\s*=\s*"owner"\s*\|\s*"admin"\s*\|\s*"moderator"\s*\|\s*"member"\s*\|\s*"guest"/.test(labels)
const normalizer = /export\s+function\s+normalizeCommunityRole\([\s\S]*?\):\s*CommunityRoleLabel\s*\{[\s\S]*?case\s+"mod"\s*:\s*return\s+"moderator"[\s\S]*?default\s*:\s*return\s+fallback/.test(labels)
const directoryUsesNormalizer = /normalizeCommunityRole\(\s*String\(\s*roleEntry\?\.\[1\]\s*\|\|\s*""\s*\)\s*,\s*joined\s*\?\s*"member"\s*:\s*"guest"\s*\)/.test(screen)
const ownerPrecedence = /community\.createdBy\s*&&\s*isSameIdentity\(community\.createdBy\)\s*\?\s*"owner"\s*:\s*normalizeCommunityRole\(/.test(screen)
const cardRoleContract = /role\?\s*:\s*"owner"\s*\|\s*"admin"\s*\|\s*"moderator"\s*\|\s*"member"\s*\|\s*"guest"/.test(card)
const callback = discovery.match(/const onIntentsChange\s*=\s*useCallback\([\s\S]*?\n\s*\)/)?.[0] || ''
const discoveryUsesStableCallbackDependencies = /const updateProfile\s*=\s*ghc\.updateProfile\s+const addToast\s*=\s*ghc\.addToast/.test(discovery)
  && /\[\s*updateProfile\s*,\s*addToast\s*,\s*meId\s*,\s*selectedIntents\s*\]/.test(callback)
  && !/ghc\.updateProfile|ghc\.addToast/.test(callback)

const checks = [
  ['community role union is canonical', validRoleType],
  ['legacy mod role and unknown-role fallback are normalized', normalizer],
  ['directory normalizes persisted role values with safe string coercion', directoryUsesNormalizer],
  ['creator ownership takes precedence over membership role', ownerPrecedence],
  ['community card accepts only canonical role labels', cardRoleContract],
  ['discovery callback uses stable values and complete dependencies', discoveryUsesStableCallbackDependencies],
]

for (const [label, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'}: ${label}`)
}
const failed = checks.filter(([, passed]) => !passed)
if (failed.length) {
  console.error(`RUN447 community role normalization: ${checks.length - failed.length}/${checks.length} passed; failed: ${failed.map(([label]) => label).join('; ')}`)
  process.exit(1)
}
console.log(`RUN447 community role normalization: ${checks.length}/${checks.length} passed (diagnostic revision 2026-12-08b)`)
