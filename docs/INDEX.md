# Documentation index — RUN667 comprehensive backend review (2026-12-09)

## Current audit and source status — RUN667 (2026-12-09)
- `backend/RUN667-COMPREHENSIVE-BACKEND-REVIEW-2026-12-09.md` — Full source-level backend review, verification results, tooling regression fixes and outstanding live acceptance gates.
- `backend/RUN666-BACKEND-AUDIT-AND-HARDENING-2026-12-09.md` — Backend hardening findings, corrected source issues and verification limitations.
- `backend/PHASE-2-MIGRATION-STRUCTURAL-AUDIT-2026-12-09.md` and `backend/MIGRATION-STRUCTURAL-INVENTORY-2026-12-09.csv` — Current source-only structural inventory of all 274 migration files; not evidence of remote application.
- `RUN661-COMPREHENSIVE-AUDIT-FOLLOW-UP-2026-12-09.md` — Stale-hold financial RPC boundary hardening, migration-inventory drift repair, verification results and outstanding release blockers.
- `RUN660-COMPREHENSIVE-PROJECT-AUDIT-2026-12-09.md` — Project-wide source inventory, dependency/security findings, financial transfer error-code hardening, verification limits and release blockers.

## Current economic integrity and referral hardening — RUN646 (2026-12-07)
- `RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md` — Community membership truth, follow/mute/restrict integrity, notification persistence and validation limits.
- `UPGRADE-WORKLOG-0.338.258.md` — RUN646 economic integrity implementation and validation record.
- `UPGRADE-WORKLOG-0.338.255.md` — RUN643 Community RSVP lifecycle.

## Messaging lifecycle and security — RUN641 (2026-12-07)
- `RUN641-MESSAGING-LIFECYCLE-AND-SECURITY-2026-12-07.md` — scheduled delivery, expiry redaction, worker lifecycle, test matrix and deployment gates.
- `RUN641-ENCRYPTION-AND-GROUP-CALL-ARCHITECTURE.md` — E2EE key-management and multiparty SFU architecture decisions.
- `UPGRADE-WORKLOG-0.338.253.md` — RUN641 implementation and validation record.

## Source and release status
- RUN667 (`0.338.269`) is the latest source-only backend review candidate, derived from RUN666. It is not production-certified; RUN547 (`0.338.200`) remains the accepted user-designated baseline.
- `CURRENT_BUILD_CONTEXT.md`, `SOURCE_OF_TRUTH.md`, `PROJECT_TRUTH.md` and `README.md` identify RUN646 (`0.338.258`) as the current source-only review candidate. RUN547 (`0.338.200`) remains the accepted baseline.
- RUN641's scheduler/expiry migration remains unapplied and its feature flags remain disabled pending review, rehearsal and worker configuration.
- Production certification remains blocked on Node 24.15.x build/typecheck, database acceptance, multi-account concurrency and browser/device acceptance.

## Latest working candidate — RUN646 (`0.338.258`)

RUN646 adds authenticated economic overview and referral attribution integrity on top of RUN644. See `docs/UPGRADE-WORKLOG-0.338.258.md`. It is a source-level candidate; it has not been production-certified.

- RUN651 cross-service workflow integrity: `UPGRADE-WORKLOG-0.338.263.md`

## Testnet application record — RUN657 (2026-12-08)
- `testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md` — Records the Testnet-only migration overlay, remote migration versions, post-application checks, held migrations and required follow-up gates. It does not certify production deployment or Mainnet readiness.

## Latest backend fixes

- RUN668 social outbox RPC build fix: `backend/RUN668-SOCIAL-OUTBOX-RPC-BUILD-FIX-2026-12-09.md`

- [RUN669 — Social Outbox RPC Result Narrowing Fix](backend/RUN669-SOCIAL-OUTBOX-RESULT-NARROWING-2026-12-09.md)

## Mainnet live reconciliation — RUN673 (2026-12-10)
- `backend/RUN673-MAINNET-LIVE-RECONCILIATION-2026-12-10.md` — Current Mainnet live migration/table state, 274-source reconciliation, overwrite risks and HOLD decision.

## Deployment test isolation — RUN673 (2026-12-10)
- `backend/RUN673-VERCEL-SESSION-ROTATION-TEST-ISOLATION-2026-12-10.md` — Ensures runtime tests that intentionally use in-memory adapters clear inherited Vercel/GHC production markers; production session durability remains fail-closed.
