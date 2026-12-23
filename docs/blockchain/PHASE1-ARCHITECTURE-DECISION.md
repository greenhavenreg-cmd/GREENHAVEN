# Architecture Decision Record — GreenHaven Blockchain Strategy

**Status:** Accepted for Testnet research/prototyping; Mainnet deployment not approved.  
**Environment lens:** TESTNET  
**Date:** 2026-12-23

## Decision
Use a hybrid, Pi-first blockchain architecture. Keep GreenHaven's existing application/database infrastructure for social, privacy, media, identity and operational data. Use Pi chain capabilities only for narrowly scoped, auditable value-bearing or public-verification workflows.

## Why
- Avoids making latency-sensitive social features dependent on blockchain availability.
- Preserves privacy and supports deletion/correction obligations for personal data.
- Builds on existing server-authoritative payment intent and entitlement patterns.
- Avoids introducing an unnecessary second token or unrelated chain.
- Allows Testnet validation before any Mainnet risk.

## Required component contracts
- `NetworkConfig`: environment profile, expected chain identity, RPC URL, contract registry and feature flags; server-only and schema-validated.
- `PiRpcAdapter`: read/query/submit operations; strict timeouts, bounded retries, typed errors and network identity verification.
- `TransactionVerifier`: verifies network, tx hash, sender/recipient, asset, amount, memo/reference, status and finality according to operation policy.
- `ChainEventInbox`: durable unique event identity, source provenance, replay protection and cursor.
- `ChainOutbox`: durable transaction intent, idempotency key, retry/dead-letter and operator visibility.
- `ReconciliationWorker`: compares internal payment/order/entitlement state with chain state and creates auditable exceptions.
- `ContractRegistry`: environment-specific address/ID, interface version, deployment tx, source hash and audit record.

## Invariants
1. No client-supplied value can choose the chain, RPC, contract or signer.
2. A payment is not complete merely because a browser callback or client-submitted tx hash says so.
3. An entitlement or fulfillment is granted once, only after verified server-side evidence.
4. All operations are idempotent under retries and duplicate events.
5. Chain and database state mismatches are visible and never silently auto-corrected in a way that transfers value.
6. Testnet and Mainnet credentials, contracts, endpoints and databases are disjoint.
7. Social/private data remains off-chain.
8. Existing Mainnet payout/withdrawal and migration release gates remain fail-closed.

## Alternatives rejected
- Put all user/application state on-chain: rejected due privacy, cost, performance and correction risks.
- Trust client SDK callbacks as settlement proof: rejected due forgery/replay risk.
- Share Testnet/Mainnet contracts or signing keys: rejected as an environment isolation failure.
- Introduce a new token or second chain before Pi capabilities are evaluated: rejected as unnecessary complexity.

## Revisit when
Pi RPC and smart-contract interfaces are stable and verified; Testnet integration has passed security and reliability tests; independent contract review is complete; Mainnet migration history is reconciled; owner approves a separate Mainnet release.
