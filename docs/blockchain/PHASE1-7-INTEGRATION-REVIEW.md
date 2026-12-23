# GreenHaven blockchain Phases 1–7 — integration review

**Review date:** 2026-12-23  
**Status:** Source branches contain the phase deliverables; several are prototypes and are NOT yet end-to-end operational integrations.

## Integration matrix

| Phase | Environment | Present in source | Operational integration status |
|---|---|---|---|
| 1. Architecture/security audit | Testnet + Mainnet | Architecture decision, threat model and readiness reports | Documentation and design baseline. Not an independent audit or deployment certification. |
| 2. Pi RPC and reconciliation | Testnet | Server-only pinned RPC adapter and deterministic verification helper | Prototype only. No durable event inbox/outbox, scheduled worker, retry/dead-letter process, metrics, or business-event consumer is connected. |
| 3. Escrow/disputes | Testnet | Buyer/seller/moderator state-machine policy and regression tests | Prototype only. No durable escrow repository/API, atomic DB transitions, private evidence storage, deployed escrow contract, custody or settlement integration. |
| 4. Pi subscriptions/entitlements | Testnet | Verification API, fixed Testnet service/contract proof policy, durable subscription row, additive entitlement resolver and client card | Source-integrated. Server now re-verifies Pi identity, binds the app UID to the authenticated GreenHaven user, checks the wallet from Pi Platform /v2/me, and binds idempotent retries to that same user/service/wallet. Live Pi Browser and Testnet acceptance remains outstanding. |
| 5. Governance/reputation/creator integrity | Testnet | Pure proposal/vote/reputation/attestation policy helpers and regression tests | Experiment only. No API endpoints, durable tables/RLS, atomic vote uniqueness, moderator authorization, appeal workflow, anti-Sybil controls or production creator review workflow. |
| 6. Security/operational review | Both | Static security boundaries, regression tests, source audit and read-only Supabase findings | Engineering checks pass on the reviewed Phase 6 heads. This is not an independent third-party audit, live end-to-end acceptance or rollback certification. |
| 7. Mainnet rollout | Mainnet | Manual feature registry, machine-checked release gate and rollout runbook | Release-control integration only. No feature is activated, no deployment is authorized and no financial rail is enabled. |

## Branch integration

### Testnet

The Phase 6 Testnet feature branch is a superset of the Phase 1–5 Testnet source changes and Phase 6 security hardening. Phase 4's subscription route is integrated into the existing membership entitlement flow. The Phase 2, 3 and 5 modules remain isolated policy/prototype components until their persistence, APIs, workers and operational consumers are implemented.

### Mainnet

The Phase 7 branch includes the Phase 1 Mainnet architecture/threat-model/decision records, Phase 6 Mainnet security and migration boundary updates, and the Phase 7 manual rollout registry/gate. It does not import Testnet RPC endpoints, Testnet service IDs, Testnet contract addresses, Testnet credentials, or Testnet database data.

## Release blockers that must remain fail-closed

1. Mainnet migration reconciliation: 138 live history records observed; 127 unmatched rows remain unresolved. No aliasing, guessing, replay or automatic migration application.
2. Independent external application and smart-contract security review.
3. Real Pi Browser Testnet acceptance for payment, subscription and recovery paths; Mainnet acceptance before any Mainnet feature.
4. Durable event reconciliation, escrow, governance and creator-integrity data paths with RLS, authorization, atomicity and concurrency tests.
5. Monitoring, incident response and tested rollback drills.
6. Explicit owner approval for each individual Mainnet feature. Approval of one feature does not authorize another.

## Financial and environment boundaries

Mainnet A2U, withdrawals, GHC transfers/settlement and Paystack transfers remain disabled/fail-closed. No Testnet secrets, IDs, contracts, RPC endpoints or data may cross into Mainnet. No Supabase migration or live data/policy mutation is performed by this source review.

## Acceptance statement

“Integrated in source” means the files, checks and client/server paths are present in the reviewed branch. It does not mean a feature is live, durable, deployed, externally audited or accepted on Pi Browser. The remaining prototype work and release blockers above must be closed before the platform can be described as fully integrated and production-ready.
