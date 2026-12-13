# RUN689 verification report

- Product: GreenHaven
- Product version: `0.338.270`
- Release train: `RUN689`
- Source: unified candidate reconciled from the user-supplied RUN685 Mainnet and RUN688 Testnet archives
- Verification date: 2026-12-12
- Status: source candidate only; no deployment or remote mutation

## Passed checks

| Check | Result |
|---|---:|
| RUN444 Testnet payment rails | 10/10 |
| RUN451 Testnet economy activation | 6/6 |
| RUN512 Testnet profile parity | 44/44 |
| RUN657 payout execution defaults | 7/7 |
| RUN684 Mainnet boundary | 28/28 |
| RUN685 world-class experience | PASS |
| RUN686 premium refinement | 19/19 |
| RUN688 registration bonus / membership policy, updated for RUN689 shared gate | 15 assertions PASS |
| RUN689 shared release parity | 19/19 |
| Secret-pattern scan | 3,599 text files; zero potential secret values |
| JavaScript checker syntax | All modified checkers passed `node --check` |
| ZIP integrity | Passed after archive creation |

The release-parity check is registered in `prebuild:checks`. The prebuild runner discovered 639 checks in dry-run mode.

## Important limitations

The complete prebuild suite, TypeScript typecheck, lint and production build were not run. The available runtime is Node `22.16.0`, while the project requires Node `24.15.0` (`.nvmrc` and `engines.node`); `node_modules` is not present in this working environment. Do not treat dry-run discovery as execution of all 639 checks.

The 100 Test Pi registration campaign is configured in source and invoked by the Pi sign-in path, but the dedicated Testnet database must first be reconciled to verify whether migration `20261125130000_run397_testnet_registration_bonus_100_pi.sql` is installed and approved. No database migration was applied.

A2U manual execution is gated in source. A live Testnet payout still requires the separate Testnet Pi app, valid Testnet credentials, funded Testnet wallet, executor key, PIN proof, wallet authorization, database readiness and provider verification. `PI_EARNINGS_AUTO_EXECUTE=false` remains intentional.

## No external actions performed

- No GitHub push or branch changes.
- No Vercel deployment or environment-variable changes.
- No Pi Developer Portal app/domain changes.
- No Supabase connection, migration, SQL mutation or data changes.
- No wallet funding, reward credit or live payment.
- Original RUN685 and RUN688 archives were not modified.
