# Release candidate 0.338.197 — RUN544

Second-pass Community production-readiness candidate. Adds durable Community polls with atomic post/poll creation, active-member-only listing and voting, option/close-time validation, aggregate counts and viewer vote state. It also hardens authenticated Community read rate limits, member-directory pagination, verified-role UI authority, stale request cancellation and bounded rendering.

**Source candidate only.** Migration `20261201170400_run544_durable_community_polls.sql` is classified `REVIEW_REQUIRED` and is not applied. No Supabase database, Git branch, Vercel deployment or environment secret was changed. The user-designated RUN529 source of truth remains accepted until the user supersedes it.

Focused RUN544 contract: 37/37. Full static suite, Node 24.15.0 dependency-backed build, disposable PostgreSQL/Testnet migration tests and Android/Pi Browser acceptance remain outstanding. See `docs/UPGRADE-WORKLOG-0.338.197.md`.
