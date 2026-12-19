# GreenHaven dual-environment database source tracks

This directory is the consolidated, auditable archive of the two independent GreenHaven database source tracks.

| Track | SQL files | Shared | Environment-only |
|---|---:|---:|---:|
| Testnet | 288 | 276 | 12 Testnet-only |
| Mainnet | 287 | 276 | 11 Mainnet-only |

- `migrations/testnet/` contains the exact 288-file Testnet source track.
- `migrations/mainnet/` contains the 276 byte-identical shared migrations plus the 11 Mainnet-only migrations from the project's isolated Mainnet source directory.
- `migration-metadata/<environment>/` contains that environment's exact source manifest and reconciliation policy.
- `TESTNET-MIGRATION-SHA256.csv` and `MAINNET-MIGRATION-SHA256.csv` provide per-file integrity digests.
- `LIVE-DATABASE-MIGRATION-INVENTORY.json` records dated live-history observations separately from source-file counts.

## Deployment layout versus archival layout

The deployable Supabase source layout already present in this project remains authoritative for its existing release tooling:

- `supabase/migrations/` — canonical Testnet chain.
- `supabase/migrations-mainnet/` — isolated Mainnet-only migrations, intentionally excluded from the Testnet CLI chain.

The `database/migrations/<environment>/` directories are complete, self-contained environment snapshots for comparison, audit, backup and release review. They are not configured as Supabase CLI migration directories and must not be used as a blind `db push` input.

## Safety and release gates

Never apply all files in either archive track to an existing database. First reconcile exact remote migration version, name, checksum and schema effects against that environment's `supabase_migrations.schema_migrations` history and live schema. Review dependencies, classification, grants, RLS, security-definer functions, financial invariants and rollback/recovery behavior. Rehearse on disposable PostgreSQL 17 before any target change.

`REQUIRED` means candidate for review, not automatic approval. `REVIEW_REQUIRED`, `REQUIRES_APPROVAL` and `PROPOSAL` remain gated. Mainnet-only SQL must never enter the Testnet chain; Testnet-only SQL must never be applied to Mainnet. No Supabase migration application, history repair, GitHub push or Vercel deployment was performed while assembling this bundle.

Live history counts in the inventory are observations dated 2026-12-16, not a claim that the connected projects remain unchanged.
