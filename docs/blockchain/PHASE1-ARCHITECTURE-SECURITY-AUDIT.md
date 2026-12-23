# GreenHaven Phase 1 — Architecture, Security & Blockchain-Readiness Audit

**Audit date:** 2026-12-23  
**Audited branch:** `testnet`  
**Audit working branch:** `phase1-blockchain-audit-testnet-20261223`  
**Environment lens:** TESTNET  
**Audited source commit:** `34272f57fad10932c888a59a3643ef842bf030bf`  
**Repository:** `greenhavenreg-cmd/GREENHAVEN`  
**Status:** Phase 1 documentation and guardrail design; no live blockchain, payment, database or deployment settings changed.

## 1. Executive outcome

GreenHaven has a usable foundation for a hybrid Pi/blockchain architecture, but this branch is **not yet blockchain-production-ready**. The inspected implementation is a Pi-enabled application with server-authoritative payment intents and conventional database-backed product services. The reviewed `lib/contracts/*` files are TypeScript application contracts, not deployed on-chain smart contracts.

**Decision:** proceed with a Testnet-only integration prototype after Phase 1 review. Do not deploy contracts, enable new money movement, or change Mainnet behavior as part of this audit.

## 2. Scope and evidence

Reviewed branch identity and divergence, package dependency declarations, root and environment-specific configuration templates, security policy, CI workflow, Pi U2A payment primitive, payment-intent creation/approval/completion route entry points, membership activation entry point, marketplace authority types, mutation contracts and Mainnet migration release-gate assertions.

The branch comparison at audit time reports the histories as diverged: `testnet` is 592 commits ahead and 399 commits behind `main` from their merge base. This is a material release risk. No merge or cross-branch cherry-pick is authorized by this audit.

**Evidence limits:** this is a source/configuration architecture audit, not a full line-by-line review of every route, every SQL migration, deployed Supabase RLS policy, live Vercel environment variable, production RPC endpoint, deployed contract bytecode or external Pi service. Those require a separate evidence-backed validation before Phase 6 sign-off.

## 3. Existing architecture inventory

| Domain | Evidence observed | Readiness / decision |
|---|---|---|
| Pi payment initiation | Browser-side Pi U2A primitive in `lib/pi-u2a-payment.ts` | Reuse only as payment initiation; never treat client callback as finality |
| Payment authority | `/api/payments/intents`, `/approve`, `/complete`; server Pi API verification imports | Good foundation; require independent transaction reconciliation and replay/idempotency tests |
| Membership | Server-side `/api/membership/activate` and completed-intent entitlement grant path | Reuse entitlement authority; contract events must not directly grant entitlements without verified finality |
| Marketplace | `lib/contracts/marketplace-authority.ts` server quote/inventory model | Application contract only; no on-chain escrow demonstrated |
| Mutation boundary | `lib/contracts/mutations.ts` states amounts/fees/settlement are server-derived | Preserve; client values are hints only |
| Orders | `lib/gh-pay/order-store.ts` explicitly non-authoritative UI/session cache | Never use local order cache as settlement evidence |
| Social, messaging, communities, media | Database/application services and APIs | Keep off-chain; store only optional public proofs/commitments on-chain |
| Blockchain SDK/RPC | Reviewed package dependencies expose `pi-backend`; no dedicated Stellar/Soroban SDK or GreenHaven RPC adapter was identified in the inspected manifest | No chain adapter or deployed contract verified |
| Environment isolation | Separate Mainnet/Testnet example profiles; distinct network flags and project configuration | Preserve hard separation; add automated mismatch guards before integration |
| Release governance | CI static/build/safety and database checks exist | Require branch protection, required checks and reviewed environment-specific approvals |

## 4. Architecture decision

Adopt a **hybrid Pi-native architecture**:

1. GreenHaven application and Supabase remain authoritative for identity, privacy, messaging, media, inventory, moderation, notifications and operational workflows.
2. Pi Network is the preferred chain integration target. Use its officially documented RPC and supported contract capabilities only after the Testnet interface and operational requirements are verified against current official documentation.
3. A server-only blockchain adapter owns network selection, RPC access, transaction lookup/submission, confirmation tracking and event normalization.
4. A durable outbox/inbox plus reconciliation worker bridges database state and chain state. Processing must be idempotent and safe under retries, duplicate events, delayed confirmations and worker restarts.
5. Smart contracts are limited to narrowly defined economic state machines such as escrow and subscription authorization. Do not put private user data, messages, media, credentials or mutable social graph data on-chain.
6. Every chain operation is environment-scoped. Network identity must be derived from server configuration and verified against the RPC's reported network/passphrase/chain identity—not accepted from the browser.

## 5. Environment separation — non-negotiable

| Control | Testnet | Mainnet |
|---|---|---|
| Git branch | `testnet` | `main` |
| Vercel project | `greenhaven-testnet` | `greenhaven` |
| Vercel environment | Preview | Production |
| Pi network | Testnet | Mainnet |
| Supabase | Dedicated Testnet project | Dedicated Mainnet project |
| RPC URL / chain identity | Testnet-only | Mainnet-only |
| Contract IDs | Testnet deployment IDs only | Separately deployed Mainnet IDs only |
| Secrets and signing authority | Testnet-only credentials | New, independently provisioned Mainnet credentials |
| Data and migrations | Testnet schema/history | Independently reviewed Mainnet migration history |

Required fail-closed checks:
- Reject `GH_DEPLOYMENT_PROFILE`, `PI_NETWORK`, public network flags, RPC identity and Vercel environment combinations that disagree.
- Reject Mainnet startup if any configured contract ID or RPC endpoint is known to be Testnet.
- Reject Testnet startup if any Mainnet contract ID, signing key, Supabase URL or Pi credential is present.
- Never use a shared signing seed, service-role key, API key, webhook secret, database URL or storage bucket across environments.
- Never accept an RPC URL, network selector, contract ID or confirmation threshold from an untrusted client request.
- Do not log secrets, signed payloads, private seeds or sensitive identity/payment metadata.
- Mainnet rollout requires separate owner approval, contract/security review, migration reconciliation, operational runbook and rollback/incident plan.

For this audit branch, no credentials, endpoints or contract IDs have been added or changed.

## 6. Security threat model and required controls

| Threat | Required control / acceptance evidence |
|---|---|
| Wrong-chain transaction or replay | Verify chain/network identity, contract address, transaction hash and environment; reject cross-network references |
| Forged payment callback | Query trusted Pi/platform or RPC source server-side; never trust browser callback or submitted tx hash alone |
| Duplicate payment/event delivery | Unique provider transaction + event identity constraints; idempotent state transitions |
| Reorg, delayed finality or dropped RPC | Explicit pending/confirmed/failed states; configurable confirmation policy; reconciliation and compensating workflow |
| Unauthorized escrow release | Contract-enforced party/condition checks; separate dispute and timeout path; no privileged unilateral release |
| Price/inventory race | Server quote and atomic inventory reservation; contract parameters bound to immutable server quote |
| Admin/operator key compromise | No private key in client or repository; least privilege, isolated signing service, dual control and rotation |
| Malicious contract upgrade | Immutable contract where feasible or timelocked, publicly auditable upgrade authority; documented emergency pause |
| Event spoofing / webhook forgery | Authenticated source, signature verification where available, event provenance and replay protection |
| Privacy leakage | No personal data, message content, media bytes or private metadata on-chain; store only minimal commitments |
| RPC outage / malicious provider | Timeouts, rate limits, health checks, independent reconciliation, fail closed for value transfer |
| Database/chain inconsistency | Durable transactional outbox, append-only audit events, reconciliation dashboard and manual exception queue |
| Dependency/supply-chain risk | Pinned lockfile, provenance review, vulnerability scanning and reproducible build checks |
| Environment contamination | CI configuration contract tests and deployment-time network identity assertions |

## 7. Integration boundaries and product recommendations

### Suitable for on-chain state machines
- Marketplace escrow: buyer funding, seller acceptance, delivery evidence reference, dispute window, release/refund resolution.
- Pi subscriptions: recurring authorization and billing lifecycle, with server-side entitlement projection.
- Optional verifiable community proposal/vote receipts, only after identity uniqueness and privacy design.
- Optional creator/content timestamp proofs using hashes, not raw content.
- Optional public reputation attestations only where consent, appeal and correction mechanisms exist.

### Must remain off-chain
- Direct messages, voice/video, private groups and presence.
- Profiles, personal details, access tokens and identity documents.
- Photos, videos, media uploads/downloads and private evidence.
- Feed ranking, reactions, comments, moderation, notifications and search.
- Inventory, drafts, carts, private orders and dispute evidence documents.

## 8. Critical gaps before Phase 2

1. No GreenHaven-owned Pi RPC adapter or chain identity assertion was verified in the inspected source.
2. No deployed escrow/dispute smart contract or contract audit evidence was identified.
3. No chain event indexer/reconciliation worker or durable event cursor was verified.
4. No contract deployment manifest, environment-scoped contract registry, ABI/interface pinning or reproducible deployment record was verified.
5. The current payment flow is a platform payment flow; it is not proof of a generic smart-contract escrow workflow.
6. A full review of SQL constraints, RLS, security-definer functions, payment intent transitions and all checkout routes is still required before value-bearing integration.
7. The branches are materially diverged; feature parity must be implemented independently and verified, not achieved by blind merge.
8. Mainnet migration release checks currently record 127 unmatched historical rows and block automatic migration application. This remains a release blocker until independently reconciled and approved.

## 9. Phase 2–7 exit criteria

- **Phase 2 — Testnet RPC/payment verification:** network identity pinning; server-only RPC client; transaction status verification; durable idempotent event inbox/outbox; replay, timeout, duplicate and outage tests.
- **Phase 3 — Testnet escrow:** reviewed contract specification; explicit states and timeouts; no unilateral operator release; dispute/refund path; invariant/property tests; independent audit before any Mainnet consideration.
- **Phase 4 — Testnet subscriptions:** explicit consent and spending limits; cancellation/expiry; duplicate charge protection; entitlement reconciliation; recovery for missed events.
- **Phase 5 — Testnet governance/reputation/creator proofs:** privacy review, Sybil resistance, appeals, consent and no sensitive personal data on-chain.
- **Phase 6 — Both branches:** independent smart-contract audit, penetration test, threat-model review, key-management review, operational game days, reconciliation and disaster recovery evidence.
- **Phase 7 — Mainnet:** separately deployed and reviewed contracts, fresh Mainnet credentials, approved migrations, owner dual-control approval, monitoring and staged rollout. No automatic promotion from Testnet.

## 10. Phase 1 conclusion

**Readiness rating: conditional / prototype-ready on Testnet only. Not Mainnet smart-contract-ready.**

Phase 1 establishes the architecture, trust boundaries, threat model, environment-isolation rules and evidence gates. It does not authorize a contract deployment, new financial rail, token launch, withdrawal/payout enablement, Mainnet migration or production behavior change.

**Next authorized engineering scope:** Phase 2 prototype on the dedicated Testnet branch only, behind explicit feature flags and with no Mainnet configuration or secrets.
