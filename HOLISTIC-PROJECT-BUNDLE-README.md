# GreenHaven holistic dual-environment project bundle

This bundle combines the uploaded `GREENHAVEN-GITHUB-READY-DUAL-ENV-CANDIDATE.zip` application project with the uploaded `GREENHAVEN-DUAL-DATABASE-MIGRATION-PACKAGE.zip` migration evidence, reconciled against the Mainnet-only SQL already present in the project archive.

## What is included

1. The complete current application repository, configuration, source, tests, release documentation and deployment workflows from the project archive.
2. A complete Testnet database source snapshot: 288 migrations.
3. A complete Mainnet database source snapshot: 287 migrations (276 shared + 11 Mainnet-only).
4. Exact per-environment manifests, SHA-256 inventories, reconciliation policies and dated live-history observations.
5. The original Supabase deployment layout and its scripts are preserved unchanged.

## Environment separation

- Testnet canonical CLI source: `supabase/migrations/`.
- Mainnet-only CLI source: `supabase/migrations-mainnet/`.
- Complete archival comparison tracks: `database/migrations/testnet/` and `database/migrations/mainnet/`.
- Mainnet and Testnet project references, histories, secrets, credentials and deployment targets must remain separate.

## Reconciliation performed

- Confirmed all 276 common migration files are byte-identical between the supplied Mainnet and Testnet source snapshots.
- Confirmed 12 Testnet-only files and 11 Mainnet-only files.
- Added the 11 isolated Mainnet-only SQL files from the current project archive to the complete Mainnet archival track.
- Rebuilt both environment manifests and SHA-256 inventories so their file lists match the actual contents exactly.
- Scoped known remote migration records to their matching environment in each reconciliation policy.
- Preserved the original canonical Supabase directories, application code, release contracts and engineering scripts.

## Important status

This is a consolidated source bundle, not a release certification. Dated live-history counts are snapshots from 2026-12-16 and must be refreshed before deployment. Source counts do not prove that remote migrations are applied or safe to replay. No migration was applied, no migration history was repaired, and no GitHub or Vercel deployment was performed.

Before any database change: export current histories, reconcile exact version/name/checksum and schema effects, review classifications, run disposable PostgreSQL 17 rehearsals, validate RLS/grants/financial invariants and obtain explicit environment-specific approval.


Latest local update: RUN754 extends actionable notifications across group chat, community activity, posts, marketplace listings/orders/reviews, and payment/transaction events. See `docs/releases/RUN754-CROSS-SERVICE-ACTIONABLE-NOTIFICATIONS-2026-12-19.md`.
