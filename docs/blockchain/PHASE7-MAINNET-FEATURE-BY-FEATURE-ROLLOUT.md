# Phase 7 — Mainnet feature-by-feature rollout control

**Status: IMPLEMENTED AS A FAIL-CLOSED ROLLOUT FRAMEWORK; NO FEATURE IS RELEASE-AUTHORIZED.**

## Purpose

Phase 7 is not a bulk Testnet-to-Mainnet merge. Each capability receives its own evidence package, approval, deployment window, smoke test, monitoring window and rollback decision. The Mainnet registry is deliberately manual-only.

## Rollout sequence

1. **Read-only identity and access** — first candidate only after independent application security review, verification of the exact Mainnet Production configuration, Pi Browser acceptance, rollback drill and explicit feature approval.
2. **Incoming Pi payments** — only after Pi Developer Portal Mainnet validation, Incoming Multisig Wallet approval, server-side transaction proof, replay/idempotency and reconciliation tests.
3. **Premium subscriptions** — requires a separately verified Mainnet contract/service identity, server-verified payment proof, durable entitlement tests, expiry/refund handling and explicit approval. Testnet service IDs and contract addresses must never be reused.
4. **Marketplace escrow/disputes** — requires an independent smart-contract audit, immutable audited deployment artifact, durable atomic state machine, custody/legal review and dispute/refund drills.
5. **Governance/reputation/creator integrity** — requires durable storage/RLS, moderator authorization, anti-Sybil, appeals, privacy and fairness reviews.
6. **Outgoing payouts and withdrawals** — disabled by default and outside this rollout. Requires a separate written financial release, Pi outgoing-wallet approval, operator dual-control and reconciliation/incident controls.

## Global hard stops

- Mainnet migration reconciliation is unresolved: 138 live history rows were observed; 127 remain unmatched. No aliasing, replay or source reconstruction by guesswork is allowed.
- Exact Vercel Production environment values and deployment identity must be verified before any rollout.
- Independent external application and smart-contract review has not been evidenced.
- Real Pi Browser Mainnet acceptance and rollback drills are outstanding.
- No Testnet secrets, service IDs, contract IDs, RPC URLs, sandbox flags, database records or migration history may enter Mainnet.
- Mainnet A2U, withdrawals, GHC transfers/settlement and Paystack transfers remain fail-closed.

## Per-feature acceptance record

A feature can move from HOLD only when its complete evidence list is attached to a reviewed change and the owner explicitly approves that feature. Approval of one feature does not authorize another. Record:
- exact source commit and PR;
- exact Mainnet project and Vercel deployment identity;
- migration checksum/reconciliation and disposable PostgreSQL rehearsal, if applicable;
- independent reviewer identity, report and remediation closure;
- positive and negative integration tests, replay/idempotency and authorization tests;
- monitoring thresholds, incident owner and tested rollback procedure;
- explicit owner approval, deployment window and post-deploy acceptance evidence.

## Current execution boundary

This phase adds release governance and machine-checked controls only. It does not merge branches, deploy, change Vercel settings/secrets, apply Supabase migrations, alter live database policies/data, deploy contracts, grant entitlements, or move money. A feature remains blocked until all of its required evidence and approval exist.
