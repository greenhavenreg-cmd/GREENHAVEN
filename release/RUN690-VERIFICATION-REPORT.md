# RUN690 verification report

- Product: GreenHaven
- Product version: `0.338.271`
- Release train: `RUN690`
- Status: shared source candidate; not pushed or deployed

## Passed source checks

- RUN690 release readiness: 42/42
- RUN690 strict Testnet preflight tests: valid synthetic Preview environment, wrong network, wrong Supabase project, public-secret exposure, missing wallet seed and weak executor-key scenarios passed
- Shared release parity: 19/19
- RUN576 deployment preflight: 21/21
- RUN686 Testnet profile: 23 profile settings + 6 server gates
- RUN684 Mainnet boundary: 28/28
- RUN683 Mainnet isolation: 16/16
- RUN657 payout execution defaults: 7/7
- RUN512 Testnet profile parity: 44/44
- RUN451 Testnet economy activation: 6/6
- RUN444 Testnet payment rails: 10/10
- RUN685 world-class experience contract: passed
- RUN686 premium refinement: 19/19
- RUN663 experience quality: 19/19
- RUN679 dependency remediation: 13/13
- RUN584 architecture authority: 21/21
- RUN648 Marketplace relationships, RUN649 reviews, RUN651 cross-service workflow, RUN653 event recovery, RUN655 outbox producers and RUN656 relationship integrity static checks passed (including 48/48 RUN655 and 36/36 RUN656)
- RUN562 onboarding contract: 110/110 through RUN576 preflight

## Important limitations

The complete ordered prebuild suite, full TypeScript typecheck, lint, production build, Playwright, PostgreSQL 17 integration/concurrency, live Pi Browser and two-account acceptance have not been certified in this runtime. The available runtime is Node `22.16.0`; the project requires Node `24.15.0`, and `node_modules` is not installed. A full `verify:static` attempt reached the frontend button-semantics checker and stopped because the `typescript` package was not installed. The GitHub CI workflow uses exact Node `24.15.0`, installs dependencies, and must pass before deployment.

The Testnet migration history must be freshly reconciled. The canonical apply order records the 100 Test Pi registration campaign migration as `APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS` with remote version `20261125065113`, but that historical record is not live verification. Six RUN657 follow-up migrations remain held: RUN644, RUN648, RUN649, RUN650, RUN655 and RUN656. RUN655/RUN656 require PostgreSQL 17 integration and concurrency acceptance. RUN684's marketplace migration remains `MAINNET_ONLY / DO_NOT_APPLY_TESTNET`.

The strict `npm run preflight:testnet` command has not been run against the user's actual Vercel Preview secrets. Its synthetic test harness passed.

## No external actions performed

No GitHub push, Vercel deployment, Pi Developer Portal change, Supabase connection or mutation, migration application, wallet funding, reward credit, A2U payout or Mainnet promotion was performed. The supplied RUN685 and RUN688 archives remain untouched.
