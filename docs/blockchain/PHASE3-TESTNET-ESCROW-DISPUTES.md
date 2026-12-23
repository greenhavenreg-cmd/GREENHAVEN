# Phase 3 — Testnet marketplace escrow and disputes prototype

## Scope

This is a Testnet-only workflow-policy prototype. It is not a deployed smart contract, custody mechanism, wallet, or funds-transfer service. It does not move Pi, hold private keys, issue refunds, release seller proceeds, mutate orders, or grant buyer/seller entitlements.

Mainnet code, credentials, contract addresses, Supabase project, Vercel Production settings, and payout/withdrawal rails are out of scope and unchanged.

## Existing GreenHaven authority

Marketplace order creation already derives seller, price, currency, quantity availability and inventory reservation on the server/database. The client-side GH Pay order store explicitly identifies itself as non-authoritative. Durable payment intents and Pi Platform API approval/completion remain the payment authority. This phase does not replace those systems.

## Workflow prototype

`lib/server/marketplace/escrow-workflow.ts` defines a deterministic policy state machine:

`awaiting_payment → funds_held → in_fulfilment → delivered → release_eligible`

Dispute path:

`in_fulfilment|delivered → disputed → release_eligible|refund_eligible`

- Only a system actor can bind a verified payment to the exact existing payment-intent ID, Pi payment ID and transaction hash.
- Only the seller can start fulfilment or mark delivery.
- Only the buyer can confirm receipt or open a dispute.
- Dispute opening freezes settlement eligibility.
- Buyer and seller may add bounded evidence references; duplicate evidence IDs are idempotent.
- A moderator distinct from both parties can record a reasoned release/refund decision.
- A seven-day dispute window is a prototype default, not a legal or operational policy approval.
- Expiry only makes release eligible; it does not release funds.

## Critical distinction: eligibility is not settlement

The state machine returns `release_eligible` or `refund_eligible` only. A separate future settlement service must enforce durable atomic state transitions, independent authorization, payment-provider capabilities, replay protection, and chain/provider verification. Until an audited escrow contract or approved Pi-compatible custody/escrow mechanism exists, do not describe Pi as held in on-chain escrow. No private key or wallet seed belongs in this application server.

## Persistence and rollout gates

Before operational use:
1. Design and independently review a Testnet-only durable schema for escrow cases, append-only audit events, evidence metadata and dispute decisions.
2. Persist each transition atomically with optimistic concurrency/version checks and idempotency keys; no in-memory fallback for financial state.
3. Store evidence in private object storage with malware/content scanning, access checks, size limits and retention policy; never put private evidence on-chain.
4. Define moderator authorization, separation of duties, appeal process, response SLAs and conflict-of-interest controls.
5. Test double delivery, duplicate payment events, concurrent buyer/seller actions, replay, late disputes, forged evidence references, moderator self-dealing, provider outage and refund failure.
6. Obtain legal/compliance and independent security review before any real-value custody or settlement.
7. Keep Mainnet feature flags disabled until separately approved and independently configured.

## Environment isolation

This code contains no configurable network URL, credential, contract address, or Mainnet selector. Phase 2's Testnet RPC adapter remains separately pinned to Pi Testnet. Never copy Testnet secrets or contract IDs into Production.
