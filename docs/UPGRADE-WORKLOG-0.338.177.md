# GreenHaven Upgrade Worklog — 0.338.177

**Candidate:** RUN506 — Direct-call control state and accessibility  
**Date:** 28 November 2026  
**Status:** Source candidate only; not approved for production.

1. Established v0.338.176 RUN505 as the exact parent source archive supplied in this conversation.
2. Verified the ZIP archive integrity before extraction.
3. Reviewed the existing direct-call sheet and call session state lifecycle.
4. Identified that local microphone/camera toggle UI state was not explicitly reset when `session.callId` changed.
5. Reset both local toggle states on call identity changes.
6. Added `aria-pressed` to microphone and camera controls so assistive technology can perceive their toggle state.
7. Added a polite, atomic live region for call-phase announcements.
8. Added a focused RUN506 regression check and registered it in `verify:static` and `prebuild:checks`.
9. Updated package, lockfile, in-app release identity, current source documents and migration manifest version to 0.338.177.
10. Preserved all SQL migrations and financial authority code; no payment, Pi, GHC, withdrawal, membership, reward, referral or curation settlement implementation was changed.

## Verification scope

The project requires **Node.js 24.15.0**. The available runtime for this pass is Node.js 22.16.0. Static verification was attempted; it stopped at the release-gate check because the versioned worklog was initially absent. The worklog has now been added; the complete static suite must be rerun.

`prebuild:checks` was also attempted and stopped because the installed dependency tree is incomplete (`typescript` cannot be resolved). A full dependency-backed TypeScript check, ESLint run and Next.js production build are therefore not certified.

## Source-only verification scope and limits

No live Supabase, Pi SDK, Pi Testnet, Pi Mainnet, Vercel deployment, GitHub push, database migration application, browser/device acceptance or real call transport test was performed. Production remains NOT APPROVED pending the supported-runtime and operator gates.

## RUN512
Testnet activation profile gains `PI_EARNINGS_ADAPTERS_ENABLED=true` and `GH_WITHDRAWAL_OPERATOR_IDS`; new `check-run512-testnet-profile-parity` guard in `verify:static`. See `RUN512-TESTNET-PROFILE-PARITY-2026-11-28.md`.

## RUN513
Shared Testnet A2U gate (`a2uTestnetGate`, `testnetOperatorFlag`): flags default on in Testnet only, withdrawal error names the missing setting; referral/curation program status follows the Testnet unlock. See `RUN513-TESTNET-A2U-GATE-AND-REFERRAL-DEFAULTS-2026-11-28.md`.

## RUN514
Post action row is one line: vote tap = like/reactions, hold = Community curation; compact story rail. New `check-run514-one-line-post-actions` guard. See `RUN514-ONE-LINE-POST-ACTIONS-AND-COMPACT-STORIES-2026-11-28.md`.

## RUN515
Media upload "Failed to fetch": `fetch(dataUrl)` blocked by CSP `connect-src`; new `urlToBlob`, CSP fixed, `STORAGE_UNREACHABLE` diagnostics, new `check-run515-media-upload-csp`. See `RUN515-MEDIA-UPLOAD-CSP-FETCH-FAILURE-2026-11-28.md`.

## RUN516
Payout failures before Pi is contacted no longer lock the request as `uncertain`; new service-role RPC `gh_pi_earnings_payout_end_execution_unstarted` (operator-applied). See `RUN516-PAYOUT-UNSTARTED-RECOVERY-2026-11-28.md`.

## RUN517
First specific payout failure code is preserved across blocked retries (operator-applied migration). See `RUN517-PRESERVE-FIRST-PAYOUT-FAILURE-CODE-2026-11-28.md`.

## RUN518
Testnet 503s traced to `permission denied` for `service_role` on tables that relied on default privileges (97 found; 27 are read directly over REST). SELECT-only grant migration added; operator applied the same GRANT manually on Testnet 2026-11-29 (not verified here). See `RUN518-SERVICE-ROLE-SELECT-GRANTS-2026-11-29.md`.

## RUN524
Shared success moment ("The Haven Seal") for confirmed withdrawal, membership, listing/community fee and GH Pay payments, registration and returning sign-in. UI only; celebrates solely after server/Pi confirmation. See `RUN524-SUCCESS-MOMENTS-HAVEN-SEAL-2026-11-29.md`.
