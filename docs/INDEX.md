# Documentation index — current RUN646 candidate

## Current economic integrity and referral hardening — RUN646 (2026-12-07)
- `RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md` — Community membership truth, follow/mute/restrict integrity, notification persistence and validation limits.
- `UPGRADE-WORKLOG-0.338.258.md` — RUN646 economic integrity implementation and validation record.
- `UPGRADE-WORKLOG-0.338.255.md` — RUN643 Community RSVP lifecycle.

## Messaging lifecycle and security — RUN641 (2026-12-07)
- `RUN641-MESSAGING-LIFECYCLE-AND-SECURITY-2026-12-07.md` — scheduled delivery, expiry redaction, worker lifecycle, test matrix and deployment gates.
- `RUN641-ENCRYPTION-AND-GROUP-CALL-ARCHITECTURE.md` — E2EE key-management and multiparty SFU architecture decisions.
- `UPGRADE-WORKLOG-0.338.253.md` — RUN641 implementation and validation record.

## Source and release status
- `CURRENT_BUILD_CONTEXT.md`, `SOURCE_OF_TRUTH.md`, `PROJECT_TRUTH.md` and `README.md` identify RUN646 (`0.338.258`) as the current source-only review candidate. RUN547 (`0.338.200`) remains the accepted baseline.
- RUN641's scheduler/expiry migration remains unapplied and its feature flags remain disabled pending review, rehearsal and worker configuration.
- Production certification remains blocked on Node 24.15.x build/typecheck, database acceptance, multi-account concurrency and browser/device acceptance.

## Latest working candidate — RUN646 (`0.338.258`)

RUN646 adds authenticated economic overview and referral attribution integrity on top of RUN644. See `docs/UPGRADE-WORKLOG-0.338.258.md`. It is a source-level candidate; it has not been production-certified.

- RUN651 cross-service workflow integrity: `UPGRADE-WORKLOG-0.338.263.md`

## Testnet application record — RUN657 (2026-12-08)
- `testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md` — Records the Testnet-only migration overlay, remote migration versions, post-application checks, held migrations and required follow-up gates. It does not certify production deployment or Mainnet readiness.
