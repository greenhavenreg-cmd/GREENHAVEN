# Upgrade worklog — RUN693 (`0.338.274`)

**Date:** 2026-12-12  
**Parent candidate:** RUN692 (`0.338.273`)  
**Status:** shared Testnet-first / Mainnet-gated source candidate; production NOT APPROVED

## Scope

RUN693 retains the Matching transactional-outbox worker's five-minute cadence using Supabase Cron (`pg_cron` + `pg_net`) because Vercel rejected the five-minute Preview Schedule under its 15-minute jitter window and the prior GitHub Actions scheduler lacked its required secrets. It inherits the RUN692 wallet-upgrades source repair. This release does not change the Pi payout route, payout reservation lifecycle, financial authorization, or execution controls.

## Implemented correction

1. Removed the Matching worker from Vercel Schedules after Vercel rejected the five-minute cadence under its 15-minute jitter window; the existing daily financial stale-hold Cron remains unchanged.
2. Configured Supabase Cron (`pg_cron`) plus `pg_net` to call the canonical GET worker route every five minutes.
3. Stored the worker bearer secret and Vercel automation-bypass secret in Supabase Vault; Vercel Preview protection remains enabled and the worker's timing-safe authorization is unchanged.
4. Added versioned operational SQL at `supabase/ops/testnet_matching_outbox_cron.sql`; updated RUN598 and RUN605 regression checks to require the Vault-backed Supabase Cron contract and reject Vercel/GitHub worker schedules.
6. Synchronized package, lockfile, in-app release identity, README, project truth, build context, documentation index, verified migration inventory, Testnet/Mainnet release contracts and source manifest to RUN693 / `0.338.274`.
7. Retained the inherited RUN692 wallet-upgrades gate before `createPiEarningsPayoutRequest`; no payout reservation, financial authorization or execution-control behavior was changed.

## Verification and limits

The focused RUN300 release-integrity check passes 22/22; RUN598 matching outbox passes 13/13; RUN605 scheduler compatibility passes 8/8; RUN632 productivity expansion passes 16/16; RUN578 foundation passes 20/20; RUN667 backend review passes 9/9; and documentation hygiene passes. The prebuild manifest parses 641 checks. The local source manifest contains 3,639 entries and all 3,639 hashes verify.

The local container provides Node 22.16.0, while this project requires Node 24.15.0 or newer within Node 24. This local environment therefore does not certify Node 24.15.0 typecheck, lint or production build. GitHub CI and Vercel Preview are the authoritative Node 24 build checks and must complete successfully. PostgreSQL 17 integration/concurrency, safe Testnet migration review/application, schedule activation and observed execution, and browser/mobile/Pi Browser acceptance remain outstanding.

The Supabase Cron worker schedule must remain operationally gated until the RUN598 outbox migration is reviewed and safely applied on Testnet and the Vercel Testnet Preview has `SUPABASE_SERVICE_ROLE_KEY`. No database mutation, migration application, payout, wallet operation, or Mainnet promotion was performed. RUN547 (`0.338.200`) remains the accepted user baseline; Mainnet promotion remains **NOT APPROVED**.


## Testnet schema follow-up — matching worker

Read-only inspection of the connected Testnet PostgreSQL 17 schema found the canonical block relation is `public.ghc_user_blocks`, with `blocker_id` and `blocked_id`; the worker had referenced a non-existent `public.gh_user_blocks`. The worker now queries `ghc_user_blocks`, and the RUN598 regression checker asserts this exact relation. Testnet RLS is enabled; service-role SELECT is granted, while `anon` and `authenticated` have no direct SELECT. No SQL was applied and no ledger or user data was changed.


## 2026-12-18 final dual-branch verification

Both isolated source candidates passed static verification, all 671 prebuild checks, TypeScript typecheck, ESLint with zero warnings, Next.js production build, and npm audit with zero vulnerabilities on Node.js 24.24.0 / Next.js 15.5.29. The documentation archive index passes 4/4 with 55 historical and 66 release documents indexed and no missing documents.

Mainnet Pi-only audit remains not approved: 19 controls pass, but RUN684 still requires disposable PostgreSQL 17 rehearsal, concurrency tests and explicit Mainnet approval; 127 live migration-history rows remain unmatched. `GH_PAYOUT_CONSENT_EPOCH` is not configured with a valid ISO-8601 UTC date, so payout re-consent is not enforced. No migrations or deployments were performed.
