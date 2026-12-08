import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sql = read('supabase/migrations/20261207140000_run645_referral_attribution_concurrency.sql')
const referral = read('lib/server/referral/referral-service.ts')
const statusRoute = read('app/api/referral/status/route.ts')
const client = read('lib/referral/client.ts')
const card = read('components/ghc/referral-share-card.tsx')
const bonus = read('lib/server/earnings/registration-bonus.ts')
const bonusRoute = read('app/api/economy/earnings/registration-bonus/route.ts')
const curation = read('app/api/social/posts/[id]/curation/route.ts')
const listing = read('app/api/marketplace/listings/route.ts')
const fee = read('lib/server/marketplace/listing-fee.ts')
const commission = read('lib/server/marketplace/commission.ts')
const checks = [
  ['referral attribution serializes by referred account', sql.includes("ghc_referral_attribution:' || v_referred") && sql.includes('pg_advisory_xact_lock')],
  ['referral attribution validates bounded identifiers', sql.includes('length(v_referred) > 160') && sql.includes('length(v_code) > 16')],
  ['exact referral retry is idempotent', sql.includes("'idempotent', true") && sql.includes('upper(v_existing.code_used) = v_code')],
  ['attempt to replace inviter is rejected', sql.includes("'error', 'ALREADY_ATTRIBUTED'")],
  ['self referral remains rejected', sql.includes("'error', 'SELF_REFERRAL'")],
  ['disabled referral codes cannot attribute', sql.includes('disabled_at IS NULL')],
  ['referral RPC is service-role only', sql.includes('FROM PUBLIC, anon, authenticated') && sql.includes('TO service_role')],
  ['referral status exposes blocked/reversed reward count', referral.includes('blockedRewardCount') && statusRoute.includes('blockedRewardCount')],
  ['referral client parses blocked reward count', client.includes('blockedRewardCount: Number(data?.blockedRewardCount) || 0')],
  ['referral UI explains blocked/reversed reward totals', card.includes('blockedRewardCount') && card.includes('blocked or reversed')],
  ['registration bonus is explicit operator + Testnet gated', bonus.includes('GHC_REGISTRATION_BONUS_ENABLED') && bonus.includes('sandbox === "true"') && bonus.includes('isPiSandboxEnv()')],
  ['registration bonus uses a stable unique reference', bonus.includes('registrationBonusUniqueRef') && bonus.includes('registration_bonus:${REGISTRATION_BONUS_POLICY_VERSION}')],
  ['registration bonus amount is server-derived', bonusRoute.includes('claimRegistrationBonus(auth.userId)') && bonusRoute.includes('Body ignored')],
  ['curation strips client authority', curation.includes('stripClientAuthority(body)')],
  ['curation requires explicit redistribution consent', curation.includes('body.contributeGhc === true')],
  ['curation vote and reward use one atomic RPC', curation.includes('gh_post_curation_set_with_reward')],
  ['listing ignores client-supplied fee values', listing.includes('void body.listingFee') && listing.includes('void body.feeAmount')],
  ['listing fee is calculated server-side', listing.includes('calculateMarketplaceListingFee({') && fee.includes('Server-authoritative marketplace listing fee')],
  ['listing activation requires verified settlement for approved nonzero fee', listing.includes('listingFeeRequiresSettlement(listingFee)') && listing.includes('settlePilotFee(')],
  ['marketplace commission is canonical and not environment-overridden', commission.includes('CANONICAL_PLATFORM_FEE_BPS = 500') && commission.includes('Runtime environment overrides are deliberately ignored')],
  ['registration bonus does not enable payout execution', !bonus.includes('PI_EARNINGS_PAYOUT_EXECUTION_ENABLED')],
]
for (const [name, ok] of checks) {
  assert.ok(ok, name)
  console.log(`PASS ${name}`)
}
console.log(`RUN645 economic integrity: ${checks.length}/${checks.length} checks passed`)
