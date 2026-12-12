# Upgrade worklog — RUN693 (`0.338.274`)

**Date:** 2026-12-12  
**Parent candidate:** RUN692 (`0.338.273`)  
**Status:** shared Testnet-first / Mainnet-gated source candidate; production NOT APPROVED

## Scope

RUN693 moves the Matching transactional-outbox worker from the GitHub Actions scheduled workflow to a Vercel Schedules Preview path target. It inherits the RUN692 wallet-upgrades source repair. This release does not change the Pi payout route, payout reservation lifecycle, financial authorization, or execution controls.

## Implemented correction

1. Declared the `matching-outbox-worker` Vercel Schedule at the existing five-minute cadence, targeting `GET /api/internal/matching/outbox-worker`.
2. Preserved the worker's timing-safe `CRON_SECRET` authorization; no authentication bypass was added.
3. Removed the GitHub Actions matching-worker workflow so the scheduled worker no longer requires separate GitHub Actions copies of `CRON_SECRET` or `VERCEL_PROTECTION_BYPASS`.
4. Kept the existing daily financial stale-hold Cron unchanged and separate from the Testnet Preview schedule.
5. Updated the RUN598 and RUN605 regression contracts to verify the Vercel Schedule, the removed legacy workflow, the exact daily financial Cron boundary and the worker's authorization.
6. Synchronized package, lockfile, in-app release identity, README, project truth, build context, documentation index, verified migration inventory, Testnet/Mainnet release contracts and source manifest to RUN693 / `0.338.274`.
7. Retained the inherited RUN692 wallet-upgrades gate before `createPiEarningsPayoutRequest`; no payout reservation, financial authorization or execution-control behavior was changed.

## Verification and limits

The focused RUN300 release-integrity check passes 22/22; RUN598 matching outbox passes 13/13; RUN605 scheduler compatibility passes 8/8; RUN632 productivity expansion passes 16/16; RUN578 foundation passes 20/20; RUN667 backend review passes 9/9; and documentation hygiene passes. The prebuild manifest parses 641 checks. The local source manifest contains 3,639 entries and all 3,639 hashes verify.

The local container provides Node 22.16.0, while this project requires Node 24.15.0 or newer within Node 24. This local environment therefore does not certify Node 24.15.0 typecheck, lint or production build. GitHub CI and Vercel Preview are the authoritative Node 24 build checks and must complete successfully. PostgreSQL 17 integration/concurrency, safe Testnet migration review/application, schedule activation and observed execution, and browser/mobile/Pi Browser acceptance remain outstanding.

The Vercel Preview schedule must remain inactive until the RUN598 outbox migration is reviewed and safely applied on Testnet. No database mutation, migration application, payout, wallet operation, or Mainnet promotion was performed. RUN547 (`0.338.200`) remains the accepted user baseline; Mainnet promotion remains **NOT APPROVED**.
