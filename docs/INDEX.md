# Documentation index — GreenHaven release engineering (2026-12-18)

## Current branch reconciliation and deployment repair
- [Release engineering document index](releases/INDEX.md)
- [Historical implementation archive index](archive/HISTORICAL-ARCHIVE-INDEX.md)

- [Complete 28-branch and Vercel reconciliation](BRANCH-RECONCILIATION-2026-12-18.md)
- [Deployment repair and GitHub Desktop instructions](../DEPLOYMENT-REPAIR/README.md)
- [RUN749 — Mainnet withdrawals disabled](releases/RUN749-MAINNET-WITHDRAWALS-DISABLED-2026-12-18.md)
- [RUN750 — Mainnet withdrawal controls and release-gate hardening](releases/RUN750-MAINNET-WITHDRAWAL-CONTROL-AND-RELEASE-GATE-2026-12-18.md)


## Current shared source candidate — RUN725 (`0.338.283`)

- [RUN725 dual-environment audit and remediation](RUN725-DUAL-ENVIRONMENT-CODEBASE-AUDIT-2026-12-13.md)
- [RUN725 visual-experience implementation report](../RUN725-VISUAL-EXPERIENCE-IMPLEMENTATION-REPORT-2026-12-13.md)

## Previous shared release controls — RUN700 (`0.338.282`)
- [RUN700 migration automation and live Testnet/Mainnet reconciliation](backend/SUPABASE-MIGRATION-AUTOMATION-AND-LIVE-RECONCILIATION-2026-12-12.md)
- [0.338.282 implementation worklog](UPGRADE-WORKLOG-0.338.282.md)

- [RUN700 — Six-plan implementation continuation](releases/RUN700-PLANS1-6-CONTINUATION-2026-12-12.md)
- [RUN699 — Plan 6 Release Packaging](releases/RUN699-PLAN6-RELEASE-PACKAGING-2026-12-12.md)
- [RUN698 — Plan 5 Full Verification](releases/RUN698-PLAN5-FULL-VERIFICATION-2026-12-12.md)
- [RUN697 — Plans 1–4 reconciliation evidence](releases/RUN697-PLANS1-4-RECONCILIATION-2026-12-12.md)
- [RUN695 implementation worklog](UPGRADE-WORKLOG-0.338.275.md) — Historical parent candidate; route-level RPC isolation and Plan 2 payout-gate changes.

## Historical shared release — RUN695 (`0.338.275`)

- [RUN693 — five-minute Testnet matching-outbox scheduling via Supabase Cron](RUN693-VERCEL-SCHEDULED-MATCHING-OUTBOX-2026-12-12.md)
- [RUN692 implementation worklog](UPGRADE-WORKLOG-0.338.273.md) — Historical parent release record.
- [RUN695 implementation worklog](UPGRADE-WORKLOG-0.338.275.md) — Plan 2 payout-gate reconciliation, route-level RPC isolation, and Plan 4 migration holds.
- [RUN690 — Testnet push-readiness and 30 upgrades](releases/RUN690-TESTNET-PUSH-READINESS-AND-30-UPGRADES-2026-12-12.md)
- [RUN690 verification report](../release/RUN690-VERIFICATION-REPORT.md)
- [Testnet release boundary](../release/testnet/README.md)
- [Mainnet release boundary](../release/mainnet/README.md)

RUN700 is the current shared source candidate. Plan 2 patch integration is carried into this candidate; Plans 1, 3, 4 and 5 remain open. Plan 6 packaging controls are implemented, but final archive creation is blocked until Plans 1–5 close. Testnet is first-to-live; Mainnet promotion remains gated. RUN700 retains the RUN693 Matching outbox scheduler integration to Supabase Cron after Vercel rejected its five-minute Preview cadence; the worker authorization and financial safeguards remain unchanged. Historical release notes below are retained for lineage and must not override the current source-of-truth documents.

## Current release engineering — RUN673 through RUN682 (package 0.338.269)

These dated release notes record the current Mainnet candidate's user-experience, release-integrity and dependency-security work. They are source/CI evidence, not live Mainnet or Testnet acceptance.

- [RUN673 — Five-section experience polish](releases/RUN673-FIVE-SECTION-EXPERIENCE-POLISH-2026-12-11.md)
- [RUN674 — Product-wide experience upgrade](releases/RUN674-PRODUCT-WIDE-EXPERIENCE-UPGRADE-2026-12-11.md)
- [RUN675 — Premium system v3](releases/RUN675-PREMIUM-SYSTEM-V3-2026-12-11.md)
- [RUN676 — Mainnet source reconciliation](releases/RUN676-MAINNET-SOURCE-RECONCILIATION-2026-12-11.md)
- [RUN677 — User-experience elite upgrade](releases/RUN677-USER-EXPERIENCE-ELITE-UPGRADE-2026-12-11.md)
- [RUN678 — Vercel prebuild repair](releases/RUN678-VERCEL-PREBUILD-REPAIR-2026-12-11.md)
- [RUN679 — Dependency security remediation](releases/RUN679-DEPENDENCY-SECURITY-REMEDIATION-2026-12-11.md)
- [RUN680 — Storage and whole-project media experience](releases/RUN680-STORAGE-AND-MEDIA-EXPERIENCE-2026-12-11.md)
- [RUN681 — Atlas premium product-experience transformation](releases/RUN681-ATLAS-PREMIUM-PRODUCT-EXPERIENCE-2026-12-11.md)
- [RUN682 — Pi Mainnet and Ecosystem listing compliance audit](PI-MAINNET-ECOSYSTEM-COMPLIANCE-AUDIT-2026-12-11.md)

RUN682 records the Pi Mainnet listing and deployment compliance audit, including the GHC/Pi-only policy blocker, missing Mainnet RPCs, media-storage readiness, and Developer Portal acceptance items. `npm run audit:pi-mainnet` provides a repeatable source check. RUN679 removes the reported npm audit findings without disabling the security gate, preserves the official Pi backend SDK package and Stellar SDK API major, and corrects the documentation-hygiene classification for these current release records. Supabase migrations remain unapplied; Mainnet promotion remains gated on the full acceptance evidence.
The documentation-hygiene gate explicitly inventories RUN673–RUN682 as current release evidence rather than treating them as unclassified historical notes.

## Current audit and source status — RUN667 comprehensive backend review (2026-12-09)
- `backend/RUN667-COMPREHENSIVE-BACKEND-REVIEW-2026-12-09.md` — Full source-level backend review, verification results, tooling regression fixes and outstanding live acceptance gates.
- `backend/RUN666-BACKEND-AUDIT-AND-HARDENING-2026-12-09.md` — Backend hardening findings, corrected source issues and verification limitations.
- `backend/PHASE-2-MIGRATION-STRUCTURAL-AUDIT-2026-12-09.md` and `backend/MIGRATION-STRUCTURAL-INVENTORY-2026-12-09.csv` — Source-only structural inventory; not evidence of remote application.
- `RUN661-COMPREHENSIVE-AUDIT-FOLLOW-UP-2026-12-09.md` — Stale-hold financial RPC boundary hardening, migration-inventory drift repair, verification results and outstanding release blockers.
- `RUN660-COMPREHENSIVE-PROJECT-AUDIT-2026-12-09.md` — Project-wide source inventory, dependency/security findings, financial transfer error-code hardening, verification limits and release blockers.

## Economic integrity and referral hardening — RUN646 (2026-12-07)
- `RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md` — Community membership truth, follow/mute/restrict integrity, notification persistence and validation limits.
- `UPGRADE-WORKLOG-0.338.258.md` — RUN646 economic integrity implementation and validation record.
- `UPGRADE-WORKLOG-0.338.255.md` — RUN643 Community RSVP lifecycle.

## Messaging lifecycle and security — RUN641 (2026-12-07)
- `RUN641-MESSAGING-LIFECYCLE-AND-SECURITY-2026-12-07.md` — Scheduled delivery, expiry redaction, worker lifecycle, test matrix and deployment gates.
- `RUN641-ENCRYPTION-AND-GROUP-CALL-ARCHITECTURE.md` — E2EE key-management and multiparty SFU architecture decisions.
- `UPGRADE-WORKLOG-0.338.253.md` — RUN641 implementation and validation record.

## Source and release status
- RUN547 (`0.338.200`) remains the accepted user-designated baseline. Later RUN673–RUN681 records are subsequent source/CI candidates and do not independently certify production.
- `CURRENT_BUILD_CONTEXT.md`, `SOURCE_OF_TRUTH.md`, `PROJECT_TRUTH.md` and `README.md` retain the explicit source and production-acceptance boundaries.
- Scheduler/expiry migrations and other review-required SQL remain unapplied pending review and rehearsal.
- Production certification requires the supported Node.js build/typecheck, database acceptance, multi-account concurrency and Pi Browser/device acceptance.

## Testnet application record — RUN657 (2026-12-08)
- `testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md` — Records the Testnet-only migration overlay, remote migration versions, post-application checks, held migrations and follow-up gates. It does not certify Mainnet readiness.

## Latest backend fixes
- RUN668 social outbox RPC build fix: `backend/RUN668-SOCIAL-OUTBOX-RPC-BUILD-FIX-2026-12-09.md`
- [RUN669 — Social Outbox RPC Result Narrowing Fix](backend/RUN669-SOCIAL-OUTBOX-RESULT-NARROWING-2026-12-09.md)

## Latest Mainnet isolation and UX work — RUN683
- `releases/RUN683-MAINNET-ISOLATION-AND-MOBILE-SHELL-2026-12-11.md` — Mainnet-only deployment profile, Pi network fence, independent Portal/Vercel/Supabase boundaries, migration policy and shared mobile navigation refinement.
- `config/mainnet-release-contract.json` and `supabase/mainnet/README.md` define the Mainnet release and database boundary; neither authorizes automatic migration execution.

## 2026-12-11

- [RUN684 Mainnet independence, atomic Pi checkout and screen redesign](releases/RUN684-MAINNET-INDEPENDENCE-ATOMIC-CHECKOUT-AND-SCREEN-REDESIGN-2026-12-11.md)

- [RUN684 Mainnet release boundary](../release/mainnet/README.md)
- [Testnet release boundary](../release/testnet/README.md)
- [RUN751 messaging and marketplace mobile repair](releases/RUN751-MESSAGING-MARKETPLACE-MOBILE-REPAIR-2026-12-18.md)

- [RUN752 Messaging and Marketplace user-facing error improvements](releases/RUN752-MESSAGING-MARKETPLACE-USER-FACING-ERRORS-2026-12-19.md)
- [RUN753 — Persistent pending-action notifications](releases/RUN753-PERSISTENT-PENDING-ACTION-NOTIFICATIONS-2026-12-19.md)
- [RUN754 — Cross-service actionable notifications](releases/RUN754-CROSS-SERVICE-ACTIONABLE-NOTIFICATIONS-2026-12-19.md)
