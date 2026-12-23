import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const source = await readFile(new URL("../lib/server/governance-integrity/experiment.ts", import.meta.url), "utf8")
for (const token of ["createGovernanceProposal", "castGovernanceVote", "tallyGovernanceVotes", "calculateExperimentalReputation", "createCreatorIntegrityAttestation", "reviewCreatorIntegrityAttestation"]) {
  assert.ok(source.includes(`function ${token}`), `missing ${token}`)
}
assert.match(source, /ALREADY_VOTED/)
assert.match(source, /mayAffectFinancialEligibility: false/)
assert.match(source, /contentSha256/)
assert.match(source, /reviewerId === input\.attestation\.creatorId/)
assert.match(source, /Object\.hasOwn\(REPUTATION_POINTS, signal\.type\)/)
assert.match(source, /Math\.max\(0, Math\.min\(100, 50 \+ rawDelta\)\)/)
assert.doesNotMatch(source, /process\.env\.(?:PI_API_KEY|PI_TESTNET_RPC_URL|PI_MAINNET_RPC_URL)/)
assert.doesNotMatch(source, /transferPi|sendPayment|walletSeed|privateKey/i)
console.log("Phase 5 governance/reputation/creator-integrity static checks passed.")
