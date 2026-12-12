# RUN691 — withdrawal single-entrypoint regression checker repair

- Product: GreenHaven
- Product version: `0.338.272`
- Release train: `RUN691`
- Base: supplied RUN690 source candidate (`0.338.271`)
- Scope: repair the stale static assertion in `scripts/check-phase-withdrawal-single-entrypoint.mjs`.

## Root cause

The Vercel build stopped at prebuild check 124/641. Five of six assertions passed. The sixth assertion expected an older route shape: an unqualified `PI_NETWORK` comparison and `a2uTestnetGate(resolvePiSandbox())` with no explicit flag list. The actual withdrawal route correctly uses `process.env.PI_NETWORK`, supplies the explicit Testnet A2U/request/execution flag list, and verifies `gate.open` before `createPiEarningsPayoutRequest`.

## Repair

Updated only the regression checker to assert the actual security contract: Testnet request flag, explicit `PI_NETWORK=testnet` scope, Pi A2U Testnet-only flag, request and execution flags, closed-gate rejection before reservation, and executor/API/wallet credential checks. The payout route itself was not weakened or changed.

## Verification

The targeted withdrawal single-entrypoint check must pass 6/6. Shared release identity is synchronized at `0.338.272` / `RUN691`. Full Node 24.15.0 prebuild, typecheck, lint and Next.js build remain required in CI.

## Deployment status

Source-only repair. No GitHub push, Vercel deployment, Supabase mutation, migration, wallet funding or Pi transfer was performed.
