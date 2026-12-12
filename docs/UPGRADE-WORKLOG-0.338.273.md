# Upgrade worklog — RUN692 (`0.338.273`)

**Date:** 2026-12-12  
**Parent candidate:** RUN691 (`0.338.272`)  
**Status:** shared Testnet-first / Mainnet-gated source candidate; production NOT APPROVED

## Scope

RUN692 repairs the failing wallet-upgrades source regression check without changing the Pi payout route, reservation behavior, financial authorization, or execution controls.

## Implemented correction

1. Updated `scripts/check-wallet-upgrades-source.mjs` to assert the exact four Testnet A2U feature flags passed to `a2uTestnetGate`.
2. Asserted that a closed gate returns `PI_EARNINGS_PAYOUT_EXECUTION_DISABLED` with HTTP 503.
3. Asserted that the gate check occurs before `createPiEarningsPayoutRequest`, preventing a request reservation while execution is disabled.
4. Synchronized package version, in-app release version, README, source-of-truth documents and release artifacts to RUN692 / `0.338.273`.

## Verification and limits

The Phase 26 wallet-ledger resilience gate passes 17/17 after adding explicit current-build-context precedence over historical prompts/worklogs. This is a documentation-only correction; wallet runtime code and financial controls were not changed. The focused wallet-upgrades source checker passes 13/13; RUN578 foundation passes 20/20; RUN300 release integrity passes 22/22; shared release parity passes 19/19; Testnet release readiness passes 42/42; Phase 23 migration integrity passes for 277 canonical migrations and 565 SECURITY DEFINER definitions; Phase 24 release review passes; RUN657 payout execution defaults passes 7/7 and its runtime test passes. The complete 641-check prebuild could not run in this local container because it has Node 22.16.0 while the project requires Node 24.15.0. This does not certify Node 24 typecheck/lint/production build, PostgreSQL 17 integration or concurrency, browser/device acceptance, or live Pi Browser behavior.

The authoritative GitHub repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`, whose pre-reconciliation head was `451e92e0495bdd451dbbcb44d2180b91da433509`. The connected GitHub App installation reports repository admin and push permissions. RUN692 source code and version were already present on that branch; this synchronization corrects the Phase 26 current-build-context precedence documentation and aligns release records with the actual repository. No force push or history rewrite was used.

No Vercel deployment, Supabase mutation, migration application, Pi transfer, wallet funding, payout or Mainnet promotion was performed. Testnet-first release validation remains required; production approval remains **NOT APPROVED**.

## Follow-up: Phase 26 build-context assertion

The Vercel prebuild later reported Phase 26 at 16/17 because the current build context did not explicitly state that earlier prompts and worklogs are historical records. Updated `docs/CURRENT_BUILD_CONTEXT.md` to establish current-source precedence and prevent archived notes from being mistaken for active release instructions. No wallet implementation, timeout, cancellation, sequencing, balance-source, Pi/GHC rail or financial behavior was changed. The Phase 26 checker is rerun against this documentation correction; full Node 24 prebuild and production acceptance remain separate release gates.
