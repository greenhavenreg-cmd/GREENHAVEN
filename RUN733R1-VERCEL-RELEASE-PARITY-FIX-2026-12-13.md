# RUN733R1 — Vercel prebuild release-parity correction

**Candidate:** GreenHaven `0.338.285` / RUN733R1
**Observed failing deployment:** Testnet branch, commit `2488d35`, Vercel prebuild check 001/663.

## Root cause

The package version was `0.338.285`, but the duplicate Mainnet release contract at `release/mainnet/release-contract.json` still declared `0.338.283`. The Mainnet release gate correctly stopped the build before the remaining checks ran. The related shared release identity also still named the previous RUN700 train.

## Correction

Synchronized the active release identity to `0.338.285` / `RUN733` across package-facing app identity, release parity, both Mainnet contract copies, release-plan metadata and active release documentation. Updated the release gate's source/overlay inventory expectations to include the RUN732 Testnet-only migration and explicitly marked that migration `EXCLUDE_FROM_MAINNET_CANDIDATE` in the Mainnet review overlay. The SQL source SHA-256 in the overlay is recorded from the migration file itself.

## Verification

- Mainnet release gate: PASS; Mainnet remains source-only and NOT APPROVED.
- RUN689 shared release parity: 19/19 PASS.
- RUN690 Testnet release readiness: 42/42 PASS.
- RUN730 dual-network A2U boundary: 16/16 PASS.
- RUN732 messaging write ACL source contract: PASS.
- RUN733 wallet Pi scope recovery / contrast / Testnet-only gate: PASS.

These targeted checks ran under the available local Node runtime. They do not replace the exact-candidate Node 24.15.0 full 663-check prebuild, dependency-backed typecheck/lint/build, browser/Pi Browser acceptance or a real Testnet A2U transaction.

## Safety boundary

This is a source-only metadata and test-inventory correction. No Supabase migration was applied, no database or financial data was changed, no Vercel deployment was initiated, no Mainnet feature was enabled, and no Pi Mainnet Developer Portal exposure was performed. Mainnet A2U remains disabled pending explicit owner approval.
