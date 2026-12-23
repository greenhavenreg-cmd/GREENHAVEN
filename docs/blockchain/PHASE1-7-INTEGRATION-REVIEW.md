# GreenHaven blockchain Phases 1–7 — integration review

**Review date:** 2026-12-23  
**Status:** Source branches contain the phase deliverables; several are prototypes and are NOT yet end-to-end operational integrations.

## Integration matrix

| Phase | Environment | Present in source | Operational integration status |
|---|---|---|---|
| 1. Architecture/security audit | Testnet + Mainnet | Architecture decision, threat model and readiness reports | Documentation and design baseline. Not an independent audit or deployment certification. |
| 2. Pi RPC and reconciliation | Testnet | Server-only pinned RPC adapter and deterministic verification helper | Prototype only. No durable event inbox/outbox, scheduled worker, retry/dead-letter process, metrics, or business-event consumer is connected. |
| 3. Escrow/disputes | Testnet | Buyer/seller/moderator state-machine policy and regression tests | Prototype only. No durable escrow repository/API, atomic DB transitions, private evidence storage, deployed escrow contract, custody or settlement integration. |
| 4. Pi subscriptions/entitlements | Testnet | Verification API, fixed Testnet service/contract proof policy, durable subscription row, additive entitlement resolver and client card | Source-integrated. Testnet migration RUN701 is present in live Testnet migration history; the subscription table has wallet_address, RLS enabled and service-role-only grants (no anon/authenticated table grants). Server re-verifies Pi identity and binds the wallet to the authenticated GH user. Live Pi Browser acceptance remains outstanding. |
| 5. Governance/reputation/creator integrity | Testnet | Pure proposal/vote/reputation/attestation policy helpers and regression tests | Experiment only. Both databases already contain general gh_reputation_events/state/snapshots/intelligence tables with RLS and policies, but the Phase 5 helper is not wired into those stores. No proposal/vote/creator-attestation tables or API, atomic governance voting, moderator authorization, appeals or anti-Sybil workflow is integrated. |
| 6. Security/operational review | Both | Static security boundaries, regression tests, source audit and read-only Supabase findings | Engineering checks pass on the reviewed Phase 6 heads. This is not an independent third-party audit, live end-to-end acceptance or rollback certification. |
| 7. Mainnet rollout | Mainnet | Manual feature registry, machine-checked release gate and rollout runbook | Release-control integration only. No feature is activated, no deployment is authorized and no financial rail is enabled. |

## Branch integration

### Testnet

The Phase 6 Testnet feature branch is a superset of the Phase 1–5 Testnet source changes and Phase 6 security hardening. Phase 4's subscription route is integrated into the existing membership entitlement flow. The Phase 2 and 3 modules remain isolated policy/prototype components until their persistence, APIs, workers and operational consumers are implemented. Phase 5 remains a separate policy experiment and is not connected to the platform's existing general reputation tables.

### Mainnet

The Phase 7 branch includes the Phase 1 Mainnet architecture/threat-model/decision records, Phase 6 Mainnet security and migration boundary updates, and the Phase 7 manual rollout registry/gate. It does not import Testnet RPC endpoints, Testnet service IDs, Testnet contract addresses, Testnet credentials, or Testnet database data.

## Vercel environment and deployment review

Read-only Vercel metadata confirms two distinct projects linked to the repository:
- Mainnet project greenhaven has Production-scoped environment variables. PI_NETWORK=mainnet, PI_ENV=production, NEXT_PUBLIC_PI_SANDBOX=false and PI_A2U_ENABLED=0. The legacy Testnet unlock/A2U marker variables that remain in Mainnet Production are explicitly false; no Testnet wallet seed or service identity is enabled by those flags.
- Testnet project greenhaven-testnet has Preview variables scoped to Git branch testnet. PI_NETWORK=testnet, NEXT_PUBLIC_PI_SANDBOX=true and Testnet unlock/A2U-test-only flags are enabled only for that branch.
- Feature branches are currently skipped by the projects' Ignored Build Step. Their Vercel status checks may show success while the deployment itself is CANCELED; this is not a deployed Preview. The Mainnet project has no Preview deployment for these feature branches.
- The current Mainnet Production deployment on main is ERROR because the live migration-history count is 138 while the deployed source checker expected 137. Phase 6/7 source branches correct that stale count to 138; Production remains unreleased until the reviewed changes are merged and the Mainnet gate is otherwise satisfied.
- No Vercel settings, environment variables, domains or deployments were changed during this review. Secret values were not read.

## Release blockers that must remain fail-closed

1. Mainnet migration reconciliation: 138 live history records observed; 127 unmatched rows remain unresolved. No aliasing, guessing, replay or automatic migration application.
2. Independent external application and smart-contract security review.
3. Real Pi Browser Testnet acceptance for payment, subscription and recovery paths; Mainnet acceptance before any Mainnet feature.
4. Durable event reconciliation, escrow, governance and creator-integrity data paths with RLS, authorization, atomicity and concurrency tests.
5. Monitoring, incident response and tested rollback drills.
6. Explicit owner approval for each individual Mainnet feature. Approval of one feature does not authorize another.

## Financial and environment boundaries

Mainnet A2U, withdrawals, GHC transfers/settlement and Paystack transfers remain disabled/fail-closed. No Testnet secrets, IDs, contracts, RPC endpoints or data may cross into Mainnet. Read-only live metadata review confirmed the Testnet RUN701 migration and subscription table boundary. No Supabase migration or live data/policy mutation is performed by this source review.

## Acceptance statement

“Integrated in source” means the files, checks and client/server paths are present in the reviewed branch. It does not mean a feature is live, durable, deployed, externally audited or accepted on Pi Browser. The remaining prototype work and release blockers above must be closed before the platform can be described as fully integrated and production-ready.
