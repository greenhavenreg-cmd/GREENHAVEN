import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8')
const target = JSON.parse(read('config/pi-a2u-dual-network-target.json'))
const mainnet = JSON.parse(read('config/mainnet-release-contract.json'))
const proposal = read('supabase/proposals/20261213_run730_a2u_qualification_multi_payment_target.sql')
const acceptance = read('supabase/tests/run730_a2u_multi_payment_qualification_acceptance.sql')
const page = read('app/admin/a2u-qualification/page.tsx')
const report = read('docs/RUN730-PI-A2U-DUAL-NETWORK-READINESS-2026-12-13.md')

const checks = [
  ['owner operational target is 11 completed A2U payments per network', target.ownerRequestedOperationalTargetPerNetwork === 11 && target.testnet.operationalTargetCount === 11 && target.mainnet.operationalTargetCount === 11],
  ['11-payment target is not misrepresented as universal Pi policy', /not asserted to be a universal published Pi listing requirement/i.test(target.notAnOfficialClaim)],
  ['five distinct fully-KYC-passed recipients remain the baseline', target.testnet.minimumDistinctFullyKycPassedRecipients === 5 && target.testnet.coreTeamGuidanceRecordedInProjectDocs === 5],
  ['Testnet evidence remains Pi Testnet and A2U-only', target.testnet.network === 'Pi Testnet' && target.testnet.qualificationRegister === 'Testnet-only' && target.testnet.paymentEvidence.includes('direction=app_to_user')],
  ['Mainnet A2U remains disabled pending outgoing-wallet approval', target.mainnet.a2uExecutionEnabled === false && target.mainnet.requiredBeforeActivation.some((item) => /outgoing-wallet approval/i.test(item))],
  ['Mainnet release contract still keeps A2U fail-closed', mainnet.mainnetRestrictions.a2uExecutionDefault === false && mainnet.mainnetRestrictions.piA2uExecutionDefault === false],
  ['no cross-environment transaction counting or credential sharing', target.crossEnvironmentRules.testnetPaymentsCountTowardMainnet === false && target.crossEnvironmentRules.mainnetPaymentsCountTowardTestnet === false && target.crossEnvironmentRules.sharedWalletCredentials === false],
  ['Testnet proposal permits multiple payments per attested Pioneer', /DROP CONSTRAINT IF EXISTS gh_pi_a2u_qualification_transactions_pi_app_uid_key/.test(proposal) && !/ADD CONSTRAINT [^;]*UNIQUE\s*\(pi_app_uid\)/i.test(proposal)],
  ['provider payment ID and txid remain unique through existing constraints', /provider_payment_id,txid,pi_app_uid/.test(proposal) && /ON CONFLICT DO NOTHING/.test(proposal) && /PAYMENT_ALREADY_COUNTED/.test(proposal)],
  ['five distinct KYC recipients remain required for core qualification', /FULL_KYC_RECIPIENT_ATTESTATION_REQUIRED/.test(proposal) && /v_recipient_count >= 5/.test(proposal) && /requiredUniqueRecipients',5/.test(proposal)],
  ['11-payment operational target is tracked separately from core criterion', /operationalTargetCount',11/.test(proposal) && /operationalTargetMet/.test(proposal)],
  ['RPC execution remains service-role-only', /REVOKE ALL ON FUNCTION/.test(proposal) && /GRANT EXECUTE ON FUNCTION/.test(proposal) && !/TO authenticated/.test(proposal)],
  ['PG17 structural acceptance checks uniqueness, KYC, target and RPC ACLs', /RUN730_RECIPIENT_UNIQUENESS_STILL_BLOCKS/.test(acceptance) && /RUN730_RPC_PRIVILEGE_BOUNDARY_FAILED/.test(acceptance) && /operationalTargetCount/.test(acceptance)],
  ['operator UI distinguishes baseline and 11-payment target and remains honest before migration', /Core Team evidence baseline/.test(page) && /11-payment GreenHaven operating target/.test(page) && /Pending the RUN730 Testnet schema proposal/.test(page) && /active qualification register/.test(page)],
  ['report records live evidence and Mainnet blockers without claiming transactions', /9 rows with `status='paid'`/.test(report) && /\*\*0\*\* transaction records/.test(report) && /Mainnet A2U is deliberately fail-closed/.test(report)],
  ['proposal remains outside executable migration directory', !read('supabase/migrations/20261110210001_pi_a2u_ecosystem_qualification.sql').includes('RUN730')],
]

let failed = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) failed += 1
}
console.log(`\nRUN730 Pi A2U dual-network readiness: ${checks.length - failed}/${checks.length} passed`)
assert.equal(failed, 0)
