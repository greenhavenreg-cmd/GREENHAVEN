# RUN749 — Mainnet withdrawal-disabled hardening

Date: 2026-12-18
Baseline: `GREENHAVEN-FULL-BRANCH-RECONCILIATION-2026-12-18.zip`
Scope: Mainnet-only withdrawal policy hardening. No withdrawal path is enabled.

## Enforced policy

- Pi earnings withdrawal request creation is disabled on Mainnet.
- Pi A2U withdrawal execution is disabled on Mainnet.
- Legacy GHC-to-Pi withdrawal requests require an explicit Testnet deployment profile, Testnet network, and non-Production runtime; any Mainnet deployment signal overrides conflicting environment values.
- Legacy withdrawal operator settlement/status transitions return `MAINNET_WITHDRAWALS_DISABLED` before mutation on Mainnet.
- Mainnet's withdrawable-balance endpoint returns a zeroed disabled response before calling the earnings ledger or wallet-authorization RPC.
- The Mainnet wallet does not mount the Pi withdrawal sheet or withdrawal PIN setup card, and the earnings dashboard hides withdrawal and reservation-release controls.
- Both root and retained Mainnet release contracts explicitly record all withdrawal and outgoing A2U switches as `false`.

## Verification

- `node scripts/check-run749-mainnet-withdrawals-disabled.mjs` — 16/16 passed after RUN750 PIN/recovery hardening.
- `node scripts/test-run749-mainnet-withdrawals-disabled.mjs` — confirms release-gate wiring and all six disabled contract flags.
- `node scripts/check-run657-payout-execution-defaults.mjs` — 7/7 passed.
- `node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/test-run657-payout-execution-defaults.mjs` — passed.
- `node scripts/check-run684-mainnet-boundary.mjs` — 28/28 passed.
- `node scripts/check-run683-mainnet-isolation.mjs` — 17/17 passed.
- `node scripts/check-supabase-mainnet-release-gate.mjs` — passed; migration release remains held.
- All four Mainnet release contract JSON files parse successfully.

## Release limitations

This is a source/archive hardening result, not a deployment. The supplied archive is explicitly marked as not release-approved: its provenance records unresolved semantic merging of retained Mainnet/PR alternatives, migration-policy/inventory reconciliation, and CI/build/deployment plus Pi Browser release validation. The local runtime is Node 22.16.0, while the project pins Node 24.15.0, and dependencies are not installed in this environment. Consequently, a full production build, complete typecheck/lint, Testnet acceptance, and Mainnet deployment were not claimed or performed. No database migrations were applied.
