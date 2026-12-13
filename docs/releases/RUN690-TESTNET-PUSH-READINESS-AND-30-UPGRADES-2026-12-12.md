# RUN690 — Testnet push-readiness and 30 hardening upgrades

**Product:** GreenHaven  
**Product version:** `0.338.271`  
**Release train:** `RUN690`  
**Source:** shared project reconciled from user-supplied RUN685 Mainnet and RUN688 Testnet archives, then hardened in RUN690.  
**Status:** source candidate prepared; not pushed or deployed.

## Release decision

RUN690 is prepared for Testnet branch CI and controlled Preview deployment after the operator provisions the dedicated Testnet environment. It is **not certified for full end-to-end Testnet acceptance yet**: the project database history must be reconciled, held migrations must be rehearsed and approved individually, and the complete Node 24.15.0 CI build must pass. This distinction prevents a source archive from being mistaken for a live, fully wired platform.

## Thirty improvements, upgrades and fixes

### Release identity and parity
1. Corrected the in-app release version, which previously lagged the package version (`0.338.269` versus `0.338.270`).
2. Advanced the shared release identity to RUN690 / `0.338.271`.
3. Aligned package, lockfile, in-app version, Testnet contract and Mainnet contract.
4. Added explicit release-train/version assertions to the shared parity check.
5. Added RUN690 readiness verification to both prebuild and static verification suites.
6. Added a strict Testnet deployment preflight command.
7. Kept one shared source tree and feature definitions for both networks.
8. Preserved separate Testnet and Mainnet Pi apps, Vercel projects and Supabase projects.

### Testnet financial and network safety
9. Removed the duplicate `GHC_MEMBERSHIP_UPGRADES_ENABLED` entry from the Testnet template.
10. Reasserted Pi Testnet network selection.
11. Reasserted Pi SDK sandbox mode.
12. Preserved the required `PI_ENV=production` API semantic independently of `PI_NETWORK=testnet`.
13. Kept Pi as the only commercial exchange rail.
14. Kept GHC peer transfers and tips disabled.
15. Kept GHC withdrawals and seller payouts disabled.
16. Enabled Testnet GHC Curation rewards.
17. Enabled Testnet GHC membership utility spending.
18. Enabled daily/activity reward flags.
19. Enabled the registration bonus campaign in the Testnet profile.
20. Preserved Testnet-only manual A2U request and guarded execution.
21. Kept unattended A2U execution disabled.
22. Kept Paystack and fiat transfers disabled.

### Mainnet isolation and promotion safety
23. Preserved Mainnet Pi-only commerce enforcement.
24. Kept Mainnet A2U and withdrawal execution closed pending separate Pi approval.
25. Kept Mainnet GHC campaigns and membership utility behind independent approvals.
26. Preserved the explicit human approval requirement for Mainnet promotion.
27. Added checks that the Testnet template cannot contain the recorded Mainnet Supabase project reference.
28. Added checks that the Mainnet template cannot contain the recorded Testnet Supabase project reference.

### Pipeline and operator readiness
29. Added a read-only strict environment preflight covering network, Vercel Preview, Supabase project, Pi credentials and wallet-seed format, A2U secret strength and controls, GHC gates, public-secret exposure and HTTPS app URL.
30. Added a 42-assertion release-readiness checker and wired it into the normal verification pipeline.

## Important database evidence and outstanding work

The canonical Testnet apply order records the 100 Test Pi registration campaign migration `20261125130000_run397_testnet_registration_bonus_100_pi.sql` as `APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS`, and the migration checklist records its remote version as `20261125065113`. This is historical evidence, not a substitute for a fresh read-only reconciliation of the current Testnet migration history before release.

The RUN657 Testnet application report records six held migrations: RUN644, RUN648, RUN649, RUN650, RUN655 and RUN656. RUN655/RUN656 require PostgreSQL 17 integration and concurrency acceptance. The current source inventory also includes the RUN684 migration explicitly classified `MAINNET_ONLY / DO_NOT_APPLY_TESTNET`; it must never be applied to Testnet. No migration is authorised by this report.

## Verification completed in this environment

- RUN690 static release readiness: 42/42.
- RUN690 strict Testnet preflight harness: valid environment, wrong network, wrong database, public-secret exposure, missing wallet seed and weak executor-key scenarios passed.
- RUN690 shared release parity: 19/19.
- RUN686 Testnet profile: 23 profile settings + 6 server gates.
- RUN657 payout execution defaults: 7/7.
- RUN512 Testnet profile parity: 44/44.
- RUN451 Testnet economy activation: 6/6.
- RUN444 Testnet payment rails: 10/10.
- RUN685 world-class experience contract: passed.
- RUN686 premium refinement: 19/19.
- RUN663 experience quality: 19/19.
- RUN679 dependency remediation: 13/13.

The complete prebuild suite, TypeScript typecheck, lint and production build have not been certified in this runtime. The available runtime is Node `22.16.0`, while the project requires Node `24.15.0`; dependencies are not installed in this environment. The full static verification attempt progressed through the earlier regression groups but stopped when `check-frontend-button-semantics.mjs` could not resolve the `typescript` package. This is an environment/dependency-install limitation, not a passed suite. CI is configured for exact Node `24.15.0`, installs dependencies, and performs static verification, typecheck, lint, safety scan and production build.

## Operator action required before Testnet deployment

1. Configure the separate Testnet Pi Developer Portal app and its client/server credentials.
2. Configure the dedicated Vercel Preview project with `config/testnet.env.example`; set `VERCEL_ENV=preview` and the correct HTTPS Testnet app URL.
3. Confirm both Supabase URLs resolve to the recorded Testnet project `jhlsjnmfpakvibuuoygx`, with the Testnet service-role credential stored only as a server secret.
4. Run `npm run preflight:testnet` in the configured Preview environment. It is read-only and must pass.
5. Reconcile the actual Testnet migration history and live schema. Rehearse held migrations on PostgreSQL 17 and apply only individually approved migrations, one at a time. Never use blind `supabase db push`.
6. Run the complete Node 24.15.0 CI workflow and Testnet Pi Browser/mobile/two-account acceptance.
7. Record Testnet acceptance evidence against the exact source commit and artifact digest.

## Explicit non-actions

No GitHub push, Vercel deployment, Pi Developer Portal update, Supabase connection or mutation, migration application, wallet funding, bonus credit, A2U payout or Mainnet promotion was performed. Original RUN685, RUN688 and RUN689 source archives remain unchanged.
