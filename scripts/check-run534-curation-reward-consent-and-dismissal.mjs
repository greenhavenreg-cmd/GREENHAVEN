import { readFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const api = read('app/api/social/posts/[id]/curation/route.ts')
const ui = read('components/ghc/post-action-bar.tsx')
const card = read('components/ghc/enhanced-post-card.tsx')
const client = read('lib/social/client.ts')
const css = read('app/globals.css')
const checks = [
  ['direct vote issuance remains disabled by Daily Claim-only policy', /GHC_ISSUANCE_POLICY_LOCKED/.test(read('supabase/migrations/20261022010077_ghc_daily_claim_only_issuance.sql'))],
  ['redistribution requires explicit boolean consent', /typeof body\.contributeGhc !== "boolean"/.test(api) && /body\.contributeGhc === true/.test(api)],
  ['no contribution is attempted without consent', /contributeGhc &&[\s\S]*?curationRedistributeEnabled\(\)/.test(api)],
  ['client defaults contribution consent to false', /contributeGhc = false/.test(client) && /contributeGhc \}\)/.test(client)],
  ['consent disclosure shows the exact percentage-scaled GHC amount', /\(\(weight \/ 100\) \* 0\.1\)\.toFixed\(4\)/.test(ui) && /deducted from your available GHC balance/.test(ui)],
  ['UI only offers the contribution opt-in when public feature flag is enabled', /redistributionUiFlag === "true" \|\| redistributionUiFlag === "1"/.test(ui)],
  ['post card forwards consent to the canonical curation client', /handleCuration = async \(choice: "upvote" \| "downvote", contributeGhc = false\)/.test(card) && /socialSetCuration\(post\.id, choice, rewardPercentage, contributeGhc\)/.test(card)],
  ['API reports direct issuance and redistribution policy distinctly', /directVoteCreditEnabled: false/.test(api) && /issuancePolicy: "DAILY_CLAIM_ONLY"/.test(api) && /balanceFundedRedistributionEnabled: redistributionEnabled/.test(api)],
  ['curation tray dismisses on outside tap and Escape', /document\.addEventListener\("pointerdown", onPointerDown, true\)/.test(ui) && /event\.key === "Escape"/.test(ui)],
  ['curation tray dismisses before switching to comment/save/share/like', /closeCuration\(\); onComment\(\)/.test(ui) && /closeCuration\(\); buzz\(8\); setSavePulse/.test(ui) && /closeCuration\(\)\s+buzz\(6\)/.test(ui) && /closeCuration\(\)\s+buzz\(8\)/.test(ui)],
  ['curation tray animation is fade-only and reduced-motion safe', /@keyframes gh-pab-panel \{ from \{ opacity: 0; \} to \{ opacity: 1; \} \}/.test(css) && /gh-pab-panel/.test(css)],
  ['vote handler derives contribution direction from its own choice argument', /onVote\(c, c === \"upvote\" && contributeGhc\)/.test(ui) && !/onVote\(c, up && contributeGhc\)/.test(ui)],
  ['no client-authoritative reward formula or balance mutation added', !/ghc_transactions|ghc_spendable_balance|INSERT INTO/i.test(ui + card + client)],
]
let passed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (ok) passed++ }
console.log(`\nRUN534 curation reward-consent and dismissal: ${passed}/${checks.length} passed`)
if (passed !== checks.length) process.exit(1)
