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

The focused wallet-upgrades source checker passes 13/13; RUN578 foundation passes 20/20; RUN300 release integrity passes 22/22; shared release parity passes 19/19; Testnet release readiness passes 42/42; Phase 23 migration integrity passes for 277 canonical migrations and 565 SECURITY DEFINER definitions; Phase 24 release review passes; RUN657 payout execution defaults passes 7/7 and its runtime test passes. The complete 641-check prebuild could not run in this local container because it has Node 22.16.0 while the project requires Node 24.15.0. This does not certify Node 24 typecheck/lint/production build, PostgreSQL 17 integration or concurrency, browser/device acceptance, or live Pi Browser behavior.

The actual GitHub repository was inspected. Its `testnet` branch points to `72347e443b9d77e84e70289318b1c80c66088357`, dated 2026-11-19, and the connected GitHub account reports `push: false`. Therefore RUN692 has not been pushed; a repository connection with write permission is required to synchronize the branch safely. No force push or history rewrite was attempted.

No Vercel deployment, Supabase mutation, migration application, Pi transfer, wallet funding, payout or Mainnet promotion was performed. Testnet-first release validation remains required; production approval remains **NOT APPROVED**.
