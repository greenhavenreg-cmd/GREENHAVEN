import fs from 'node:fs'

const context = fs.readFileSync('contexts/ghc-context.tsx', 'utf8')
const communities = fs.readFileSync('components/ghc/communities-screen.tsx', 'utf8')
const features = fs.readFileSync('components/ghc/community-features-ui.tsx', 'utf8')
const discovery = fs.readFileSync('components/ghc/discovery-grid-screen.tsx', 'utf8')
const checks = [
  ['community role updates use the canonical Conversation role union', /const groupRoles: NonNullable<Conversation\["groupRoles"\]> =/.test(context) && /\[memberId\]: "member"/.test(context)],
  ['poll loading derives stable selected Community identity', /const selectedPollCommunityId = selected\?\.id \|\| ""/.test(communities)],
  ['poll loading derives selected membership before effect execution', /const selectedPollCommunityJoined = selected \? isJoined\(selected\) : false/.test(communities)],
  ['poll effect depends on scalar selection and membership values', /\[selectedPollCommunityId, selectedPollCommunityJoined, communityIdentityId, loadCommunityPolls\]/.test(communities)],
  ['poll vote synchronisation uses a normalised confirmed option', /const confirmedVotedOption = Array\.isArray\(userVoted\)/.test(features)],
  ['poll vote effect avoids complex dependency expressions', /\[poll\.id, confirmedVotedOption\]/.test(features)],
  ['Discovery account reset is isolated from profile refreshes', /setLocalFollowing\(new Set\(\)\)\s*actionInFlightRef\.current\.clear\(\)\s*\}, \[meId\]\)/.test(discovery)],
  ['Discovery connection intents refresh when the profile changes', /setSelectedIntents\(resolveUserIntents\(meId, ghc\.profile as any\)\)\s*\}, \[meId, ghc\.profile\]\)/.test(discovery)],
]
let failed = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) failed++
}
console.log(`RUN548 build repair: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
