# Phase 5 — Testnet governance, reputation and creator-integrity experiments

## Scope and isolation

This phase adds pure policy helpers for experimentation and review. It is Testnet-only and is not a production governance system, reputation service, content-rights determination, smart contract, or persistent ledger. No runtime route, database migration, wallet operation, token, GHC reward, payout, membership entitlement or financial eligibility decision is introduced.

The experiment contains no Pi RPC URL, environment selector, credential, contract address or Mainnet setting. It inherits the Phase 2 Testnet RPC adapter only through the stacked Testnet review branch; this module itself has no network dependency.

## Governance

- Bounded proposal fields and a controlled category allowlist.
- Proposal windows are explicit; votes are accepted only while open and within the window.
- One immutable vote per proposal/member. Exact retries are idempotent; changed second votes are rejected.
- Tally deduplicates proposal/member pairs defensively.
- This is one-member-one-record policy logic, not proof of unique human identity or Sybil resistance. No Pi token-weighted voting or on-chain vote is implied.

## Reputation experiment

Only server-verifiable event classes are accepted: completed trade, confirmed delivery, upheld policy violation and upheld fraud finding. Event IDs are deduplicated and scores are bounded to 0–100 with an explainable baseline. Likes, follows, views, tips, wallet balance and self-reported claims are excluded.

Scores are informational only. They must not decide marketplace visibility, account access, dispute outcomes, lending, payments, payout priority or membership eligibility. A production reputation service needs durable event provenance, appeal/correction flows, anti-collusion analysis, fairness testing, privacy review and independent abuse testing.

## Creator integrity

Attestations bind a creator claim to a content ID and SHA-256 fingerprint; raw content and private evidence are not placed on-chain or in this record. Claims are limited to original work, licensed work, collaboration and AI-assisted work. A reviewer other than the creator must provide a bounded evidence reference before recording a review outcome.

A fingerprint proves only that a byte sequence matches a fingerprint; it does not prove authorship, ownership, licence validity or absence of plagiarism. A verified status means the supplied review process accepted the evidence, not a legal conclusion. Evidence storage, access controls, reviewer independence, appeals and retention require separate implementation and review.

## Persistence and operational gates

Before any user-facing rollout:
1. Add a Testnet-only durable schema with append-only audit history and strict RLS/service authorization.
2. Enforce unique (proposal_id, voter_id), unique event IDs and unique attestation IDs at the database layer.
3. Use atomic transactions and optimistic concurrency for proposal closure, votes and review transitions.
4. Add moderator role authorization, conflict-of-interest controls, evidence retention and appeal workflows.
5. Test replay, concurrent votes, identity duplication, vote stuffing, event forgery, collusion, reviewer self-dealing and correction/appeal.
6. Conduct independent smart-contract/security, privacy, fairness and abuse review.
7. Keep all features disabled for Mainnet until separate approval and independent environment configuration.

## Relationship to Phase 4

Phase 4 Pi subscription and membership entitlement integration is a separate prerequisite in the overall sequence and is not implemented or certified by this phase. No subscription, payment or entitlement state is read or modified here.
