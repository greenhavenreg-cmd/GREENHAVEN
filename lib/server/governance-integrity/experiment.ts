/**
 * Phase 5 — Testnet governance, reputation and creator-integrity experiments.
 *
 * Pure policy helpers only. No persistence, chain writes, token voting, wallet
 * authority, rewards, ranking side-effects or financial eligibility decisions.
 */
export type GovernanceVoteChoice = "support" | "oppose" | "abstain"
export type ProposalStatus = "draft" | "open" | "closed" | "cancelled"

export type GovernanceProposal = {
  id: string
  authorId: string
  title: string
  summary: string
  category: "community" | "marketplace" | "creator" | "platform"
  opensAt: string
  closesAt: string
  status: ProposalStatus
}

export type GovernanceVote = {
  proposalId: string
  voterId: string
  choice: GovernanceVoteChoice
  castAt: string
}

export type VoteResult =
  | { ok: true; vote: GovernanceVote; duplicate: boolean }
  | { ok: false; error: "INVALID_INPUT" | "PROPOSAL_NOT_OPEN" | "VOTING_NOT_ACTIVE" | "ALREADY_VOTED" }

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : ""

const validDate = (value: string) => Number.isFinite(Date.parse(value))

export function createGovernanceProposal(input: {
  id: string
  authorId: string
  title: string
  summary: string
  category: GovernanceProposal["category"]
  opensAt: string
  closesAt: string
}): GovernanceProposal | null {
  const id = clean(input.id, 96)
  const authorId = clean(input.authorId, 128)
  const title = clean(input.title, 120)
  const summary = clean(input.summary, 2000)
  if (!id || !authorId || title.length < 8 || summary.length < 20) return null
  if (!["community", "marketplace", "creator", "platform"].includes(input.category)) return null
  if (!validDate(input.opensAt) || !validDate(input.closesAt)) return null
  if (Date.parse(input.closesAt) <= Date.parse(input.opensAt)) return null
  return { id, authorId, title, summary, category: input.category, opensAt: input.opensAt, closesAt: input.closesAt, status: "draft" }
}

export function activateProposal(proposal: GovernanceProposal, now: string): GovernanceProposal | null {
  if (!validDate(now) || proposal.status !== "draft") return null
  if (Date.parse(now) >= Date.parse(proposal.closesAt)) return null
  return { ...proposal, status: Date.parse(now) >= Date.parse(proposal.opensAt) ? "open" : "draft" }
}

export function castGovernanceVote(input: {
  proposal: GovernanceProposal
  voterId: string
  choice: GovernanceVoteChoice
  now: string
  existingVotes: GovernanceVote[]
}): VoteResult {
  const voterId = clean(input.voterId, 128)
  if (!voterId || !validDate(input.now) || !["support", "oppose", "abstain"].includes(input.choice)) {
    return { ok: false, error: "INVALID_INPUT" }
  }
  if (input.proposal.status !== "open") return { ok: false, error: "PROPOSAL_NOT_OPEN" }
  const now = Date.parse(input.now)
  if (now < Date.parse(input.proposal.opensAt) || now >= Date.parse(input.proposal.closesAt)) {
    return { ok: false, error: "VOTING_NOT_ACTIVE" }
  }
  const prior = input.existingVotes.find(v => v.proposalId === input.proposal.id && v.voterId === voterId)
  if (prior) {
    return prior.choice === input.choice
      ? { ok: true, vote: prior, duplicate: true }
      : { ok: false, error: "ALREADY_VOTED" }
  }
  return {
    ok: true,
    duplicate: false,
    vote: { proposalId: input.proposal.id, voterId, choice: input.choice, castAt: input.now },
  }
}

export function tallyGovernanceVotes(votes: GovernanceVote[]) {
  const unique = new Map<string, GovernanceVote>()
  for (const vote of votes) {
    if (!vote || typeof vote.proposalId !== "string" || !vote.proposalId.trim() ||
        typeof vote.voterId !== "string" || !vote.voterId.trim() ||
        !["support", "oppose", "abstain"].includes(vote.choice)) continue
    const key = JSON.stringify([vote.proposalId, vote.voterId])
    if (!unique.has(key)) unique.set(key, vote)
  }
  const result = { support: 0, oppose: 0, abstain: 0, total: unique.size }
  for (const vote of unique.values()) result[vote.choice] += 1
  return result
}

export type ReputationSignalType =
  | "completed_trade"
  | "delivery_confirmed"
  | "policy_violation_upheld"
  | "fraud_finding_upheld"

export type VerifiedReputationSignal = {
  subjectId: string
  eventId: string
  type: ReputationSignalType
  verified: true
  occurredAt: string
}

/**
 * Reputation is an explainable, capped Testnet experiment.
 * Likes, follows, views, tips, wallet balances and self-reported claims are excluded.
 */
const REPUTATION_POINTS: Record<ReputationSignalType, number> = {
  completed_trade: 8,
  delivery_confirmed: 4,
  policy_violation_upheld: -10,
  fraud_finding_upheld: -20,
}

export function calculateExperimentalReputation(
  subjectId: string,
  signals: VerifiedReputationSignal[],
) {
  const unique = new Map<string, VerifiedReputationSignal>()
  for (const signal of signals) {
    if (
      signal.subjectId === subjectId &&
      signal.verified === true &&
      clean(signal.eventId, 128) &&
      validDate(signal.occurredAt) &&
      Object.hasOwn(REPUTATION_POINTS, signal.type) &&
      !unique.has(signal.eventId)
    ) unique.set(signal.eventId, signal)
  }
  const accepted = [...unique.values()]
  const rawDelta = accepted.reduce((sum, signal) => sum + REPUTATION_POINTS[signal.type], 0)
  const score = Math.max(0, Math.min(100, 50 + rawDelta))
  return {
    score,
    baseline: 50,
    delta: score - 50,
    signalCount: accepted.length,
    positiveSignals: accepted.filter(s => REPUTATION_POINTS[s.type] > 0).length,
    negativeSignals: accepted.filter(s => REPUTATION_POINTS[s.type] < 0).length,
    explanatoryOnly: true as const,
    mayAffectFinancialEligibility: false as const,
  }
}

export type CreatorIntegrityClaim = "original_work" | "licensed_work" | "collaboration" | "ai_assisted"
export type CreatorIntegrityStatus = "pending" | "verified" | "challenged" | "rejected"

export type CreatorIntegrityAttestation = {
  id: string
  creatorId: string
  contentId: string
  contentSha256: string
  claim: CreatorIntegrityClaim
  status: CreatorIntegrityStatus
  createdAt: string
  reviewedAt?: string
  reviewerId?: string
  evidenceRef?: string
}

/** Stores only a content fingerprint and a bounded private-evidence reference, never content itself. */
export function createCreatorIntegrityAttestation(input: {
  id: string
  creatorId: string
  contentId: string
  contentSha256: string
  claim: CreatorIntegrityClaim
  now: string
}): CreatorIntegrityAttestation | null {
  const id = clean(input.id, 96)
  const creatorId = clean(input.creatorId, 128)
  const contentId = clean(input.contentId, 128)
  const hash = clean(input.contentSha256, 64).toLowerCase()
  if (!id || !creatorId || !contentId || !validDate(input.now)) return null
  if (!/^[a-f0-9]{64}$/.test(hash)) return null
  if (!["original_work", "licensed_work", "collaboration", "ai_assisted"].includes(input.claim)) return null
  return { id, creatorId, contentId, contentSha256: hash, claim: input.claim, status: "pending", createdAt: input.now }
}

export function reviewCreatorIntegrityAttestation(input: {
  attestation: CreatorIntegrityAttestation
  reviewerId: string
  decision: "verify" | "challenge" | "reject"
  evidenceRef: string
  now: string
}): CreatorIntegrityAttestation | null {
  const reviewerId = clean(input.reviewerId, 128)
  if (!["verify", "challenge", "reject"].includes(input.decision)) return null
  const evidenceRef = clean(input.evidenceRef, 256)
  if (!reviewerId || reviewerId === input.attestation.creatorId || !evidenceRef || !validDate(input.now)) return null
  if (input.attestation.status !== "pending" && input.attestation.status !== "challenged") return null
  const status: CreatorIntegrityStatus =
    input.decision === "verify" ? "verified" :
    input.decision === "challenge" ? "challenged" : "rejected"
  return { ...input.attestation, status, reviewerId, reviewedAt: input.now, evidenceRef }
}
