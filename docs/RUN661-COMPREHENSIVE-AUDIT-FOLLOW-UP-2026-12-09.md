# RUN661 — Comprehensive audit follow-up

**Date:** 2026-12-09  
**Package:** `gh-connect@0.338.269`  
**Source:** uploaded RUN660 archive  
**Status:** source-only hardening candidate; **NOT production-certified**  
**Accepted user baseline:** RUN547 (`0.338.200`)

## Executive summary

RUN661 follows the RUN660 comprehensive source audit. It addresses two concrete findings discovered during independent verification:

1. The privileged stale-hold maintenance endpoint trusted loosely typed JSON from service-role RPCs and contained `any` escape hatches in a financial recovery path.
2. The generated migration manifests had drifted from the canonical migration directory, causing `check-project-truth.mjs` and the full static suite to fail.

RUN661 does not change payment state transitions, payout policy, SQL, remote database state, or provider behavior. It adds validation around the existing server-authoritative flow and regenerates source inventory artifacts from canonical SQL files.

## Source inventory and coverage

The uploaded RUN660 archive contains 4,150 ZIP entries (3,533 regular files after extraction). Its main source inventory is 334 API route handlers, 14 app pages, 234 React components, 13 context modules, 897 scripts and 274 SQL migrations. The audit coverage included identity/session and Pi auth boundaries; wallet, GHC/PI payment and payout flows; membership/rewards/referrals; Marketplace offers, orders, reviews and buyer protection; Community governance and social privacy; messaging lifecycle and outbox workers; Discovery/Connect/Match; productivity, creator and research workspaces; environment/build/release policy; database RLS/SECURITY DEFINER source contracts; and responsive/accessibility regression gates.

This is a source inventory and regression review, not a claim that every user journey has been exercised on a live deployment.

## Source changes

### 1. Stale-hold RPC boundary hardening

Files:
- `app/api/economy/maintenance/release-stale-holds/route.ts`
- `lib/server/economy/stale-hold-contract.ts`
- `scripts/check-run661-stale-hold-boundary.mjs`
- `scripts/test-run661-stale-hold-contract.mjs`

Changes:
- Removed `Record<string, any>` and other `any` use from the stale-hold maintenance route.
- Narrowed RPC JSON values from `unknown` to validated records before reading properties.
- Filtered RPC result arrays to object records; malformed primitive/array/null entries are ignored.
- Required bounded request/user identifiers before enqueueing an operator review or querying the Pi provider.
- Accepted atomic amounts only when represented as non-negative safe integers; malformed, fractional, exponent-form and unsafe values are omitted rather than coerced.
- Added a 512 KiB response ceiling to the matured GHC reward-hold read.
- Kept the existing rule: attempted or ambiguous payouts are never automatically released; provider-evidenced releases still require a matching Pi Testnet payment identifier, confirmed cancellation and no transaction ID.

The helper module is pure and has no network or database side effects.

### 2. Migration inventory drift repair

The canonical source directory contains **274 SQL migration files**. The project-truth check identified drift in `VERIFIED_MANIFEST.txt` and `MIGRATION-SOURCE-MANIFEST.csv`. Both files were regenerated using the repository's existing deterministic `scripts/generate-migration-inventory.mjs` tool. The generated checklist and Testnet review order were already synchronized and were not rewritten.

Current source classifications:
- REQUIRED: 125
- REQUIRES_APPROVAL: 1
- PROPOSAL: 2
- REVIEW_REQUIRED: 146

This is repository metadata only. It is not proof of remote migration application and does not authorize `supabase db push`.

### 3. Verification gate registration and project status

RUN661 static and runtime tests are registered in the prebuild and pretypecheck flows; the static check is also registered in `verify:static`. The documentation index and current source-status documents now identify RUN661 as the latest review candidate while preserving RUN547 as the accepted user baseline.

## Verification evidence

| Gate | Result |
|---|---:|
| RUN661 stale-hold boundary | 10/10 |
| RUN661 runtime contract tests | PASS |
| Project truth | 11/11 |
| Generated migration inventory `--check` | PASS; all four outputs synchronized |
| RUN660 project hardening | 18/18 |
| RUN660 transfer-error runtime tests | PASS |
| SECURITY DEFINER source ACL audit | 609 declarations pass |
| RUN582 financial API boundary | 34/34 |
| RUN645 economic integrity | 21/21 |
| RUN520/RUN570 payout failure safety | 15/15 |
| RUN516 payout recovery | 10/10 |
| RUN384 storage/migration source checks | 13/13 |
| RUN653 service event checks | 16/16 |
| RUN654 domain outbox checks | 30/30 |
| RUN655 atomic outbox producer checks | 48/48 |
| RUN656 discovery/relationship checks | 36/36 plus runtime PASS |
| RUN657 payout defaults | 7/7 plus runtime PASS |

`npm run verify:static` was started from the beginning and reached the RUN652 notification-bridge checks before the execution window expired. The remaining RUN653–RUN661 checks were executed separately and passed. Therefore this is not reported as a completed full-suite run.

The complete 618-command prebuild was not executed because this environment has Node `22.16.0`, while the project requires `^24.15.0`. Project dependencies are not installed in this environment, so a complete dependency-backed TypeScript check, ESLint run and Next.js production build were not available. The source's TypeScript compiler package is not installed locally; a global compiler alone cannot reproduce the project dependency/type environment.

## Unchanged safety boundaries

- `PI_NETWORK=testnet` and `NEXT_PUBLIC_PI_SANDBOX=true` remain in the Testnet profile.
- `PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false` remains unchanged.
- `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false` remains unchanged.
- `PI_EARNINGS_AUTO_EXECUTE=false` remains unchanged.
- No payout, wallet, Pi payment, GHC ledger, membership entitlement, reward balance or other financial record was mutated.
- No SQL migration was added, edited, applied or marked as applied.
- No GitHub push or Vercel deployment was performed.

## Outstanding release blockers

1. The latest captured dependency audit still reports 23 known advisories (2 critical, 14 high, 6 moderate, 1 low). This is the 2026-12-08 artifact, not a fresh registry audit. Compatible dependency remediation requires Node 24.15.x and a registry-connected install environment; do not suppress advisories or force incompatible overrides.
2. Run `npm ci`, fresh `npm audit`, `npm run typecheck`, `npm run lint`, and `npm run build` on Node 24.15.x.
3. Reconcile the 274 source migrations with current Testnet migration history and actual database objects. The RUN644/RUN648/RUN649/RUN650/RUN655/RUN656 held set and RUN598/RUN655/RUN656 dependency chain require database review and disposable PostgreSQL acceptance before further application.
4. Execute the held migration SQL and concurrency harnesses on disposable PostgreSQL 17, then obtain explicit approval before any Testnet mutation.
5. Complete two-account, Android, Pi Browser, desktop, keyboard/screen-reader and real-device acceptance.
6. E2E encryption/device key management, multiparty SFU calls, storage-object expiry deletion, and external push-provider delivery remain incomplete or gated as documented in RUN660.

## Release decision

**NOT APPROVED for production or Mainnet.** RUN661 is a source-only hardening candidate. RUN547 remains the accepted user-designated baseline. Testnet payout requests, execution and automatic execution remain disabled.
