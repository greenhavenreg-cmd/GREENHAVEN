# RUN689 — Unified Testnet-first / Mainnet-gated release framework

**Product version:** 0.338.270  
**Release train:** RUN689  
**Source baseline:** supplied RUN685 Mainnet + RUN688 Testnet archives  
**Status:** source candidate; not deployed

## Decision

GreenHaven is one product, not two separately evolving applications. The Testnet and Mainnet deployments must use the same product version, source commit, feature definitions, route contracts and migration source set. Testnet is first to live. Mainnet is promoted only after the exact Testnet source commit passes the required release evidence and a human approver authorizes promotion.

The two environments retain independent Pi Developer Portal apps, Vercel projects, Supabase projects, credentials, wallets, storage and migration histories. Their configuration and staged feature gates differ by design.

## Source reconciliation

The supplied archives both declared package version `0.338.269`, but the Testnet archive contained 19 changed shared files and five additional files compared with the Mainnet archive. Several differences were intentional environment behaviour; others were an inconsistent mixture of Mainnet-only checks and Testnet-only checks. In particular, some Testnet marketplace routes imported the Pi-only helper while still referring to `isMainnetDeployment`, leaving unresolved references. RUN689 consolidates the code into one shared source tree and uses explicit environment policy helpers.

The shared code now:
- Enforces Pi-only marketplace listing currency, listing fees and order settlement in both environments.
- Allows GHC membership utility spending only when the environment-specific membership gate permits it. Testnet is enabled; Mainnet requires both a feature flag and a separate compliance approval.
- Reports the same membership capability field from the identity API in both environments.
- Keeps GHC transfer, tip, withdrawal and seller payout rails disabled in the Testnet activation profile.
- Separates manual, authenticated Testnet A2U execution from unattended automatic execution. Manual execution requires the execution flag and all existing worker checks; `PI_EARNINGS_AUTO_EXECUTE=false` continues to prevent unattended execution.

## Testnet-first sequence

1. Build and deploy the Testnet profile from the canonical source commit.
2. Run the complete prebuild and release-parity suite.
3. Reconcile the Testnet migration history; rehearse migrations on PostgreSQL 17; apply only individually approved migrations.
4. Verify Pi authentication, registration reward, wallet authorization, U2A, A2U, checkout, fulfillment, refunds, ledger invariants, Curation, membership, marketplace, notifications, messaging and recovery.
5. Run security, abuse, rate-limit, concurrency, idempotency, backup/restore and operator-readiness tests.
6. Record the evidence bundle against the source commit, product version and build artifact digest.
7. Promote that exact source commit to Mainnet only after a named human approval.
8. Activate Mainnet features progressively; keep each financial or policy-sensitive capability independently gated.

## Important reward and payout qualifications

The Testnet profile enables the one-time cumulative 100 Test Pi registration campaign. The sign-in route calls an idempotent reward reconciler, but the source migration `20261125130000_run397_testnet_registration_bonus_100_pi.sql` is marked REVIEW_REQUIRED in the supplied history. The campaign cannot be considered live until the dedicated Testnet database's migration history is reconciled and the migration is separately approved/applied. This source-only work did not mutate a database.

The Testnet profile enables the request and guarded manual A2U execution switches. Request creation and readiness check only the request/execution gates; manual user execution does not require the unattended auto-execution flag. A real Testnet payout still requires the dedicated Pi Testnet app, valid Testnet API credentials, a funded Testnet wallet, executor secret, verified user identity, payout wallet authorization, PIN proof, database readiness, and provider-side verification. Automatic execution remains disabled.

The Mainnet registration campaign, GHC Curation rewards, GHC membership utility spending and A2U remain gated. Testnet success does not constitute Pi Core Team approval, Mainnet wallet approval, or production funding.

## Promotion gate

The machine-readable source of truth is `config/release-parity.json`; the checker is `scripts/check-run689-release-parity.mjs`. The checker is included in `prebuild:checks`. It validates version consistency, network separation, feature gates, Pi-only commerce, Testnet registration campaign configuration, Mainnet restrictions and manual-vs-automatic A2U separation.

## Explicit non-actions

No Supabase migration was applied. No GitHub push, Vercel deployment, Pi Developer Portal change, secret provisioning, wallet funding or live transaction was performed. The supplied archives remain intact. Full Node 24.15.x build certification is outstanding because the available runtime is Node 22.16.0.
