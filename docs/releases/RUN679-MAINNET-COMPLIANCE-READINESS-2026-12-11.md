# RUN679 — Mainnet compliance and deployment stabilisation

**Date:** 11 December 2026  
**Source package:** `gh-connect@0.338.269` (version intentionally held; legacy release-contract checks pin it)  
**Source archive:** `GREENHAVEN-0.338.269-RUN678-MAINNET-PREBUILD-REPAIR-2026-12-11.zip`  
**GitHub repository:** `greenhavenreg-cmd/GREENHAVEN`  
**Working branch:** `fix/run679-mainnet-compliance-readiness-20261211`  
**Target:** dedicated Mainnet Production Vercel project and Supabase project  
**Status:** review candidate; not a Mainnet listing approval or production release certification.

## Changes in this candidate

- Corrected the RUN585 architecture gate to validate all discovered CSS files rather than hard-code an obsolete count of six.
- Mainnet withdrawal-health diagnostics now mark Testnet-only Pi wallet-authorization RPC/table checks as skipped while outgoing payouts are disabled. This avoids known PGRST202/404 noise without weakening payout authorization.
- The Mainnet stale-hold cron now exits safely before financial RPCs while Mainnet financial execution is disabled.
- Mainnet marketplace listing creation and marketplace order payment reject GHC-denominated commerce.
- Mainnet community creation fee selection is forced to Pi.
- Mainnet membership activation rejects GHC settlement.
- Marketplace and community fee controls hide GHC choices in Pi-only client mode; legacy GHC-priced listings are not purchasable in the Mainnet client.
- Mainnet environment template and prebuild contract explicitly require Pi-only commerce and keep A2U disabled until both Mainnet and outgoing-wallet approvals are confirmed.
- The Vercel Mainnet Production project received explicit production-only variables: `NEXT_PUBLIC_PI_NETWORK=mainnet`, `NEXT_PUBLIC_GHC_ENV=production`, `GHC_PI_ONLY_COMMERCE=1`, `NEXT_PUBLIC_GHC_PI_ONLY_COMMERCE=1`, `PI_A2U_TESTNET_ONLY=true`, `PI_A2U_MAINNET_APPROVED=0`, and `PI_A2U_OUTGOING_WALLET_APPROVED=0`. Testnet Preview values were not changed.

## Validation performed

- RUN671 Mainnet profile contract: 16/16 passed locally after RUN679 additions.
- Migration inventory: 277 canonical files; generated manifests and Testnet apply order pass `--check`. RUN679 is marked Mainnet-applied and held from Testnet replay.
- RUN585 architecture gate: 17/17 passed locally after the CSS count fix.
- Full Node 24 dependency-backed install, TypeScript, ESLint, Next production build, and Pi Browser device acceptance have not yet run for this branch.
- GitHub Actions / Vercel Preview validation is pending.
- No production deployment was triggered from this branch.

## Production and Supabase observations

- Mainnet Vercel project ID: `prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti`.
- Production domain: `greenhaven-mauve.vercel.app`; Vercel reports the project domain as verified. This is not proof that Pi Developer Portal domain validation is complete.
- Mainnet Supabase project `zvxymzwahfafeuyxvpzz` is ACTIVE_HEALTHY (PostgreSQL 17.12). All 104 public tables observed had RLS enabled.
- The Mainnet Supabase database initially reported no Storage buckets and no Edge Functions. The `gh-media` bucket is named in configuration but was not present in the live storage catalog at audit time. Media storage acceptance is therefore blocked.
- The database advisor initially reported 20 duplicate permissive-policy warnings for two deny-all policies on `ghc_global_emission_demand` and 12 unindexed FK columns. After RUN679, the duplicate-policy count is zero, all 12 expected indexes are present, and the Supabase advisor reports no warning-severity issues. Three RLS-enabled tables still have no client policies (INFO; service-only tables), and 144 unused-index notices remain (INFO; low-traffic database, do not drop without workload evidence).
- RUN679 migration `20261211215020_run679_mainnet_policy_index_cleanup` was applied to the dedicated Mainnet Supabase project. It removed only one duplicate deny-all policy and added 12 non-unique FK indexes. The matching SQL is stored in `supabase/migrations/20261211215020_run679_mainnet_policy_index_cleanup.sql`. Do not replay it on Mainnet.
- A seven-day Vercel runtime-error aggregation identified 16 `PGRST202` failures for `gh_pi_wallet_authorization_get` across `/api/identity/wallet-authorization`, `/api/identity/me`, and `/api/economy/earnings/withdrawable`, plus one missing stale-hold RPC on an earlier deployment. RUN679 now short-circuits all three Mainnet request paths and the cron before those Testnet-only financial RPCs. These fixes are not yet deployed or runtime-verified.

## Dependency security hold

The latest available GitHub audit artifact reported 23 findings: 2 critical, 14 high, 6 moderate, 1 low. Important direct/transitive findings included Next.js 15.5.26, DOMPurify, Playwright, sharp, undici, minimatch, source-map-js, cross-spawn, axios and the deprecated `pi-backend@0.1.3` dependency tree (`stellar-sdk` and axios). The audit artifact marked several as fixable but marked the `pi-backend`/Stellar and axios chain as not automatically fixable.

No dependency versions or lockfile entries were changed in RUN679 because a dependency-backed install and regression suite were not available in the working environment. Do not declare the 23 findings resolved. Next.js 15.5.29 is the supported security backport for the existing Next 15 line; ESLint 9 is EOL and needs a controlled ESLint 10 migration with compatible config. `isomorphic-dompurify` 4.x has a Node.js floor compatible with Node 24.15+, but is a major-version upgrade and needs sanitizer regression tests.

## Pi official documentation review

The following official Pi documentation was reviewed on 11 December 2026:

- Mainnet Listing Requirements: https://developers.minepi.com/docs/build-first-app/MainnetListing
- Register Your App: https://developers.minepi.com/docs/build-first-app/RegisterApp
- Launching on Pi Mainnet: https://developers.minepi.com/docs/build-first-app/Launch
- Production App Access: https://developers.minepi.com/docs/build-first-app/Production
- Pi Sign-in: https://developers.minepi.com/docs/use-native-features/PiSignIn
- Using Pi URLs: https://developers.minepi.com/docs/build-first-app/urls

Relevant requirements include a fully functional professional app; developer KYC before listing submission; no misleading Pi trademark use; Pi SDK authentication only; Pi-only transactions (no non-Pi tokens or fiat); minimal essential data collection; avoiding unnecessary external redirects; a separately registered Mainnet app; verified production domain; sandbox disabled; server-side Pi payment approval/completion; and an approved app wallet. Incoming multisig wallet approval is required for U2A payment processing. A2U is not generally available to all Mainnet apps and requires explicit outgoing-wallet approval.

## Pi Developer Portal items not verifiable from repository access

The Pi Developer Portal is an authenticated Pi Browser account surface. Repository and Vercel access cannot prove the portal checklist state. Before listing, the operator must confirm in the actual Mainnet app's Portal configuration:

1. The app is registered on **Pi Mainnet** (not a converted Testnet app; network choice is immutable).
2. The production URL is exactly `https://greenhaven-mauve.vercel.app` and its Pi domain validation checklist is complete.
3. `https://greenhaven-mauve.vercel.app/validation-key.txt` returns the exact current Portal validation key as plain text (keep the file/route available after verification).
4. Pi Sign-in is enabled, the OAuth Client ID belongs to this Mainnet app, and production redirect URIs use the verified host.
5. The Server API Key is generated for this Mainnet app and configured only as a server secret; it is not a Testnet key.
6. The app wallet is created and its Mainnet wallet/migration status is confirmed. For U2A, the Incoming Multisig Wallet application is approved and connected.
7. A2U remains disabled unless Pi has explicitly approved this Mainnet app's outgoing wallet and the matching wallet credentials are securely provisioned.
8. The app name, English description, logo, preview images, privacy information and all Portal configuration metadata are accurate and comply with Pi trademark guidance.
9. Developer KYC is complete for the submitting developer/team.
10. Complete a real, low-value U2A payment from Pi Browser after the wallet and server credentials are approved; verify server-side approval and completion. Do not run a live transaction until the operator confirms it is authorized.

## Outstanding release blockers

- Dependency audit must be reduced to zero known critical/high findings (and the remaining findings explicitly accepted or fixed); regenerate `package-lock.json` through npm, never hand-edit the lockfile.
- Run Node 24.15.x dependency-backed install, typecheck, lint, static checks, all tests, and production build on this branch.
- Run a Testnet/Preview Pi Browser two-account/device acceptance suite before Mainnet promotion.
- Complete Mainnet Pi Developer Portal checklist and prove the exact validation-key response without exposing the key in logs.
- Create and configure private Mainnet Storage buckets and policies, including `gh-media`; test authenticated upload, signed download, deletion/retention and unauthorized access across feed, stories, profile, messaging, community, creator, and marketplace surfaces.
- Complete end-to-end Pi U2A payment approval/completion and wallet reconciliation after wallet approval.
- Audit all remaining GHC/fiat surfaces, legacy data and external links against Pi-only transaction rules; keep non-Pi payment/payout rails disabled.
- Verify app branding/logo, listing copy, screenshots and privacy policy in the Portal.
- Do not promote or announce Mainnet listing readiness until every item above has evidence.

## Migration safety note

The user had previously placed a migration hold pending completion of the broader Phase 1–10 work. RUN679 did apply the small, additive policy/index cleanup described above. No further Supabase migrations or Storage bucket changes should be applied until the user explicitly lifts the remaining migration hold.
