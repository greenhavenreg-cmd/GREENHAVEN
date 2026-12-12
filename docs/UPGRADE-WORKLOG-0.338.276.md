# Upgrade worklog — 0.338.276 / RUN696

**Scope:** Plans 1–4 of the current six-plan programme.  
**Base:** `greenhavenreg-cmd/GREENHAVEN` `testnet` commit `7b95924c14045b983a44a9295a8decb754d26061`.  
**Disposition:** Local review candidate; not pushed, merged, deployed or production-approved.

## Implemented in this candidate

- Synchronized package, lockfile, app release, release parity and Mainnet release contract to `0.338.276`.
- Added the live Plans 1–4 reconciliation report with separate confirmed facts, heuristic migration mappings, blockers and explicit non-mutation boundaries.
- Added a deterministic Plans 1–4 source contract and registered it in static verification and prebuild.
- Preserved the RUN695 route-level Mainnet regression proving blocked withdrawal/wallet-authorization/stale-hold handlers do not invoke forbidden RPC/network boundaries.
- Updated the current source-of-truth, build context, README and documentation index so stale migration counts and prior unverified RUN679 statements do not override the current live evidence.
- Prepared source manifest and archive checksum as Plan 4 packaging artifacts.

## Verification

- RUN696 deterministic evidence contract: 13/13.
- RUN683: 16/16; RUN684: 28/28; RUN694: 16/16; RUN689: 19/19; RUN690: 42/42; RUN679 dependency contract: 13/13; migration source manifest: 277/277.
- RUN695 route runtime regression: pass, zero forbidden RPC/network calls.
- Base commit GitHub CI run `48951651829` passed on exact Node 24.15.0, including full static, RLS, security-definer ACL, typecheck, lint, production safety and Next.js build. Dependency security audit run `48951651815` also passed.
- Full CI has not yet run on the modified RUN696 file set. Local runtime is Node 22.16.0 and no dependency tree is installed; do not represent the local candidate as fully verified.

## Live blockers

See `docs/releases/RUN696-PLANS1-4-RECONCILIATION-2026-12-12.md`. In summary: Mainnet Vercel Production has stale Testnet-only variable drift and latest deployment ERROR; Testnet latest Preview is from a non-testnet branch; Mainnet `gh-media`, wallet-authorization table and two RPCs are absent; migration source/history mappings remain incomplete; Mainnet remains fail-closed and unapproved.

## Safety

No Supabase migrations, history edits, environment-variable changes, secret reads, wallet operations, payouts, ledger changes, deployments, PR merges or Git pushes were performed. Mainnet approval remains NOT APPROVED.

## Scope

This is a source candidate and does not alter wallet-upgrades or financial authorization. Existing financial authorization and execution controls, including the `createPiEarningsPayoutRequest` path, remain guarded by the independent Testnet-only network/sandbox/request/execution checks and do not gain a Mainnet approval path. No payout or wallet operation was performed. This candidate does not certify Node 24; the PostgreSQL 17 migration rehearsal remains a prerequisite.
