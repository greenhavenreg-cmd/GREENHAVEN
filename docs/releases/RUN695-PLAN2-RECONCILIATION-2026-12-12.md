> **Historical snapshot notice (superseded 2026-12-12):** This report records the local RUN695 implementation-time state. The RUN696 live reconciliation supersedes its live migration-history and release-readiness statements. In particular, Mainnet history now confirms RUN679 as applied under remote version `20261211215020`; current Testnet/Mainnet history counts and live Vercel/Supabase blockers are recorded in [RUN696](RUN696-PLANS1-4-RECONCILIATION-2026-12-12.md). Do not use this historical report as the current environment or migration status.

# RUN695 — Plan 2 payout-gate reconciliation and route regression hardening

**Candidate:** GREENHAVEN 0.338.275  
**Base:** Testnet commit `7b95924c14045b983a44a9295a8decb754d26061` (RUN693 / 0.338.274)  
**Baseline archive SHA-256:** `6487a512315316c92bd69239dc0838fac29402fdb935c5ce80b0166eba71a55b`  
**Status:** Local candidate only; not merged, deployed, or release-approved.

## PR #9 four-flag gate reconciliation

PR #9's four-flag A2U request gate is Testnet-only. The following exact assignments remain in `config/testnet.env.example` and are asserted by the Testnet release-readiness checks:

- `PI_A2U_TESTNET_ONLY=true`
- `PI_A2U_ENABLED=true`
- `PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=true`
- `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=true`

The Testnet request and execution path remains subject to its sandbox/network checks, explicit operator gate, PIN proof, wallet consent, executor readiness and settlement safeguards. Automatic execution remains a separate control and stays `PI_EARNINGS_AUTO_EXECUTE=false` in the supplied Testnet example.

`PI_A2U_TESTNET_ONLY` is not copied into either Mainnet template. RUN683's existing rule rejecting Testnet-only flags in Mainnet configuration is retained. `config/mainnet.env.example` and `release/mainnet/.env.example` are byte-identical.

Mainnet remains fail-closed with explicit values:

- `PI_A2U_MAINNET_APPROVED=0`
- `PI_A2U_OUTGOING_WALLET_APPROVED=0`
- `PI_A2U_ENABLED=0`
- `PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0`
- `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0`
- `PI_EARNINGS_AUTO_EXECUTE=false`
- `PI_EARNINGS_ADAPTERS_ENABLED=0`
- GHC withdrawal, GHC commerce and Paystack transfer flags disabled.

RUN684 and RUN694 now check the same separation: Testnet's four-flag gate is asserted in the Testnet template; Mainnet rejects Testnet-only variables and requires every Mainnet approval/execution switch to remain off.

## Route-behavior regression

RUN695 adds an executable route-level regression using the actual Next route handlers with isolated dependency fixtures. It invokes:

- `GET /api/economy/earnings/withdrawable`
- `GET`, `POST`, and `DELETE /api/identity/wallet-authorization`
- `GET` and `POST /api/economy/maintenance/release-stale-holds`

The test asserts the disabled/blocked HTTP responses and instruments rate-limit, ledger, wallet-authorization, grant/revoke, consent-proof, privileged database, payout orchestration and fetch boundaries. All forbidden calls must remain at zero. The regression is wired into both `verify:static` and `prebuild:checks`.

## Plan 4 migration hold — documentation only; no application

The following migration work remains deferred to Plan 4 and must not be applied as part of Plan 2:

1. PR #7 / RUN679 Mainnet policy-index cleanup migration `20261211215020_run679_mainnet_policy_index_cleanup.sql`. It is not part of this candidate's source overlay; the PR's claim that it was applied on Mainnet remains unverified and must be reconciled against the actual Mainnet Supabase migration history before any action.
2. RUN684 Mainnet-only atomic Pi marketplace migration `20261211220000_run684_mainnet_atomic_pi_marketplace.sql`. It remains `MAINNET_ONLY` and `HOLD_FOR_DISPOSABLE_PG17_REHEARSAL`; it is explicitly excluded from the Testnet apply order.
3. Reconcile the full source migration inventory (277 files) against the live Mainnet migration history (126 observed rows, 124 unmatched in the RUN684 plan). Unmatched history must be investigated; no applied migration may be replayed and no migration may be silently promoted to auto-apply.
4. Reconcile the Testnet and Mainnet migration histories independently, validate checksums and dependencies, classify every candidate migration, rehearse on disposable PostgreSQL 17 databases, then require explicit environment-specific approval.
5. Regenerate the source SHA-256 manifest only in Plan 6, after the final release file set is frozen; the inherited RUN693 manifest remains a historical baseline and is not represented as a fresh RUN695 manifest.

**No Supabase migration was applied.** No `supabase db push`, migration repair, migration-history update, database mutation, production environment change, payout, wallet operation, deployment or promotion was performed.

## Verification performed in the local work session

- RUN683 Mainnet isolation: 16/16.
- RUN684 Mainnet boundary: 28/28.
- RUN694 Mainnet payout isolation: 16/16.
- RUN694 deployment identity / financial posture runtime: 6 assertions passed.
- RUN695 route-behavior regression: withdrawable GET, wallet-authorization GET/POST/DELETE, identity GET, stale-hold GET/POST passed; zero forbidden RPC/network calls.
- Dependency lock integrity: passed.
- Security-definer source ACL audit: 614 declarations passed source-level checks; live database grants/catalog state remain unverified.
- Mainnet environment templates: SHA-256 identical (`55b637be028a0e571d23419ac2e319eafc05f08f414c6b740ebc4b904d219317`).
- `npm audit --offline --json` reported zero findings using locally available metadata; this is not a substitute for a fresh online audit.
- Targeted RUN690 release-readiness: 42/42; shared release parity: 19/19; RUN679 dependency-remediation contract: 13/13; RUN657 payout defaults: 7/7; documentation hygiene: PASS.
- Full `npm run verify:static` was attempted but exceeded the available 300-second execution window while progressing through the broader Phase 16 suite; the latest log showed no failing assertions before timeout. It is not recorded as a complete pass.

## Verification not completed

The available local runtime is Node `22.16.0`, while the project requires exact Node `24.15.0`. `npm ci --legacy-peer-deps` could not complete because the container cannot resolve `registry.npmjs.org` (`EAI_AGAIN`); no complete dependency install was produced. The typecheck and lint scripts stopped at their explicit Node-version guard before invoking TypeScript or ESLint, and the production build stopped at the prebuild Node-version guard. The online `npm audit` endpoint also failed with `EAI_AGAIN`; the offline audit result is informational only. Consequently, the full Node 24.15.0 prebuild, dependency-backed TypeScript typecheck, ESLint, fresh online `npm audit`, and Next.js production build have **not** been run on this candidate. Do not mark the candidate fully verified or release-ready until those checks pass on Node 24.15.0 (the repository CI workflow pins that exact runtime).
