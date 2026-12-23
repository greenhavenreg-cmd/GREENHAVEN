import assert from "node:assert/strict"
import {
  createGovernanceProposal,
  activateProposal,
  castGovernanceVote,
  tallyGovernanceVotes,
  calculateExperimentalReputation,
  createCreatorIntegrityAttestation,
  reviewCreatorIntegrityAttestation,
} from "../lib/server/governance-integrity/experiment.ts"

const start = "2026-12-23T05:00:00.000Z"
const close = "2026-12-24T05:00:00.000Z"
const proposal = createGovernanceProposal({
  id: "proposal-1", authorId: "creator-1", title: "Improve community moderation",
  summary: "Introduce a transparent community moderation review process.",
  category: "community", opensAt: start, closesAt: close,
})
assert.ok(proposal)
assert.equal(createGovernanceProposal({ ...proposal, title: "x" }), null)
assert.equal(activateProposal(proposal, start)?.status, "open")
const active = activateProposal(proposal, start)
assert.ok(active)
const vote = castGovernanceVote({ proposal: active, voterId: "member-1", choice: "support", now: start, existingVotes: [] })
assert.equal(vote.ok, true)
if (!vote.ok) throw new Error("expected vote to succeed")
assert.equal(vote.duplicate, false)
const retry = castGovernanceVote({ proposal: active, voterId: "member-1", choice: "support", now: start, existingVotes: [vote.vote] })
assert.equal(retry.ok && retry.duplicate, true)
assert.equal(castGovernanceVote({ proposal: active, voterId: "member-1", choice: "oppose", now: start, existingVotes: [vote.vote] }).ok, false)
assert.equal(castGovernanceVote({ proposal: active, voterId: "member-2", choice: "support", now: close, existingVotes: [] }).ok, false)
assert.deepEqual(tallyGovernanceVotes([vote.vote, vote.vote]), { support: 1, oppose: 0, abstain: 0, total: 1 })
assert.deepEqual(tallyGovernanceVotes([
  { proposalId: "proposal:one", voterId: "member", choice: "support", castAt: start },
  { proposalId: "proposal", voterId: "one:member", choice: "oppose", castAt: start },
  { proposalId: "proposal", voterId: "member-2", choice: "unknown", castAt: start },
]), { support: 1, oppose: 1, abstain: 0, total: 2 })

const signals = [
  { subjectId: "seller-1", eventId: "trade-1", type: "completed_trade", verified: true, occurredAt: start },
  { subjectId: "seller-1", eventId: "trade-1", type: "completed_trade", verified: true, occurredAt: start },
  { subjectId: "seller-1", eventId: "delivery-1", type: "delivery_confirmed", verified: true, occurredAt: start },
  { subjectId: "seller-1", eventId: "fake-1", type: "completed_trade", verified: false, occurredAt: start },
  { subjectId: "seller-1", eventId: "fraud-1", type: "fraud_finding_upheld", verified: true, occurredAt: start },
]
const reputation = calculateExperimentalReputation("seller-1", signals)
assert.equal(reputation.score, 42)
assert.equal(reputation.signalCount, 3)
assert.equal(reputation.mayAffectFinancialEligibility, false)
assert.equal(calculateExperimentalReputation("other-user", signals).score, 50)

const attestation = createCreatorIntegrityAttestation({
  id: "attest-1", creatorId: "creator-1", contentId: "post-1", contentSha256: "a".repeat(64),
  claim: "original_work", now: start,
})
assert.ok(attestation)
assert.equal(createCreatorIntegrityAttestation({
  id: "bad-hash", creatorId: "creator-1", contentId: "post-1", contentSha256: "not-a-hash",
  claim: "original_work", now: start,
}), null)
assert.equal(reviewCreatorIntegrityAttestation({
  attestation, reviewerId: "creator-1", decision: "verify", evidenceRef: "private-evidence:1", now: start,
}), null)
const reviewed = reviewCreatorIntegrityAttestation({
  attestation, reviewerId: "moderator-1", decision: "verify", evidenceRef: "private-evidence:1", now: start,
})
assert.equal(reviewed?.status, "verified")
assert.equal(reviewCreatorIntegrityAttestation({
  attestation: reviewed, reviewerId: "moderator-2", decision: "reject", evidenceRef: "private-evidence:2", now: start,
}), null)
console.log("Phase 5 governance, reputation and creator-integrity regression: 18 assertions passed.")
