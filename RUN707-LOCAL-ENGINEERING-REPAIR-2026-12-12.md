# RUN707 — Local engineering repair report

Date: 2026-12-12. Package version preserved at `0.338.282`.

## Repairs made

- Added exact source aliases for the observed generated Testnet migration-history records. The reconciliation tool still refuses fuzzy matching.
- Preserved the duplicate RUN406 remote history row as an explicit unresolved blocker instead of silently mapping both rows to one SQL source or rewriting history.
- Updated the canonical migration inventory generator and its checker so migrations already observed in Testnet history are labelled `APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS`, not `REVIEW_THEN_APPLY`.
- Corrected stale RUN701 membership-statistics documentation to reflect the observed live history record `20261212203721` / `20261212190000_run701_platform_and_community_membership_statistics`; the migration must not be replayed based on the local filename.
- Corrected the release-gate migration inventory expectations for 279 Testnet SQL files plus one isolated Mainnet SQL file (280 combined).
- Added explicit assertions for exact alias keys, source-manifest membership and the duplicate-history blocker.

## Current read-only reconciliation

- Live Testnet history: 271 rows.
- Unique source mappings: 270.
- Unresolved remote row: duplicate `run406_server_read_privilege_reconciliation` at remote version `20261125075936`.
- Nine source files have no unique Testnet history mapping: seven review/validation candidates and two auth-control-plane migrations documented as Mainnet-applied only.
- No SQL migration, payout, reward issuance, database repair, GitHub commit/ref update or deployment was executed by this report.

## Verified checks

- RUN700 source/reconciliation contract: 21/21.
- RUN700 migration reconciler regression: 16/16.
- RUN701 membership statistics: 10/10.
- Migration source manifest: 280/280 entries synchronized.
- Supabase migration layout regression: 5/5.
- Project truth: 11/11.
- Mainnet release gate: passed; remains NOT APPROVED.
- RUN696 Plans 1–4 evidence contract: 17/17.
- RUN657 payout execution defaults: 7/7.
- RUN694 Mainnet payout isolation: 16/16.
- RUN645 economic integrity: 21/21.
- RUN534 curation consent: 13/13.
- Registration bonus: 18/18.
- RUN397 membership/rewards/referral: 16/16.
- RUN560 membership entitlement compatibility: 120/120.
- RUN561 membership benefit integration: 130/130.

The full dependency-backed static suite, TypeScript, lint and production build are not claimed: the available runtime is Node 22.16.0, while the project guard requires Node 24.15.0, and dependencies are not installed. The local working tree is not a Git clone, and network DNS is unavailable in the shell. The GitHub branch was read through the connected GitHub integration, but no remote commit was written.

## Remaining release blockers

1. Verify SQL-effect/checksum equivalence for every alias, resolve the duplicate RUN406 row through provenance review, and decide dispositions for the nine source files without unique Testnet mappings.
2. Run the full checks on Node 24.15.0 with the lockfile-installed dependencies.
3. Configure the required Testnet-only credentials through Vercel's secure settings, not source control or chat, then test authorized provider-backed payouts and reward/membership flows.
4. Keep Pi ad verification/credits disabled until server-side verification is implemented and approved.
5. Do not apply migrations automatically, do not alter Mainnet, and do not mark payouts paid without authoritative provider receipts and ledger reconciliation.
