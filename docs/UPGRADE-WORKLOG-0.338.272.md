# Upgrade worklog — RUN691 (`0.338.272`)

**Date:** 2026-12-12  
**Parent candidate:** RUN690 (`0.338.271`)  
**Status:** shared Testnet-first / Mainnet-gated source candidate; production NOT APPROVED

## Scope

RUN691 is a focused release-integrity and withdrawal-regression repair on the shared GreenHaven source tree. It retains the RUN690 Testnet-first / Mainnet-gated architecture and does not create separate Testnet and Mainnet product implementations.

## Implemented corrections

1. Updated the withdrawal regression contract to reflect the current strict withdrawal route: explicit Testnet network scope, Testnet-only and A2U flags, independent withdrawal request/execution approval, executor readiness before funds can be reserved, and the required PIN proof / wallet authorization boundary. The route's financial safeguards were not relaxed.
2. Synchronized the project source-of-truth documentation with package version `0.338.272` and RUN691, preserving the historical release record.
3. Synchronized the README release identity with package version `0.338.272` and RUN691, and retained the explicit production `NOT APPROVED` boundary.
4. Refreshed the RUN691 source manifest for the corrected README. The manifest is intended to identify the exact source contents of this candidate.

## Inherited safeguards retained

The shared release continues to use server-authoritative identity and authorization, domain APIs/RPCs, Supabase RLS and constraints, durable state, and separate Testnet/Mainnet deployment configuration and credentials. Pi remains the commercial payment rail; GHC remains a separate in-app reward/utility asset. No combined Pi/GHC ledger, client-side financial authority, automatic migration, or automatic Mainnet promotion is introduced by this worklog's scope.

## Verification evidence

The following focused checks passed in the local candidate before this worklog was added:

- RUN578 phase-one foundation: 20/20.
- RUN300 release integrity: 22/22.
- RUN689 shared release parity: 19/19.
- RUN690 Testnet release readiness: 42/42.
- RUN691 source-manifest checksum verification and ZIP integrity.

The subsequent Vercel Node 24.24.0 prebuild progressed through check 345 of 641. Checks for Phase 18 media session cache, Phase 19 creator commerce, Phase 20 payout durable limits, Phase 21 private-surface durable controls, Phase 22 marketplace atomic transitions, and Phase 23 migration integrity passed. Phase 24 then stopped because this canonical versioned worklog was absent from the candidate. This document repairs that missing release artifact; it does not claim that the remaining prebuild, TypeScript, lint, production build, PostgreSQL 17 integration/concurrency, or live Pi Browser acceptance have passed.

## Outstanding gates and release decision

- Re-run the full Vercel Node 24 prebuild and production build after this document and its manifest entry are committed.
- Complete TypeScript, lint, browser/device, and PostgreSQL 17 integration/concurrency validation.
- Reconcile target Supabase migration histories and held migrations individually; do not use `supabase db push` or blind replay.
- Keep Testnet validation as the release path. Mainnet migration reconciliation, Pi approval/funding/credentials, and explicit human promotion approval remain separate requirements.

RUN691 is a source candidate, not a deployed or production-certified release. Production approval remains **NOT APPROVED**. No Vercel deployment, Supabase mutation, migration application, Pi transfer, wallet funding, payout, or Mainnet promotion is recorded by this worklog.
