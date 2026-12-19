> **Inventory update — 17 December 2026:** The source counts and Testnet history totals in older paragraphs below are historical. Use `DUAL-ENVIRONMENT-RECONCILIATION-REPORT.md` for the 16 December snapshot: 288 Testnet source files, 11 isolated Mainnet-only files, 279 Testnet history rows and 137 Mainnet history rows. Testnet and Mainnet remain independently gated; no bulk replay or automatic migration application is authorized.

# GreenHaven Supabase migration boundaries

## Testnet

`supabase/migrations/` is the canonical migration chain for the Testnet release target. Apply only after reviewing the Testnet project's own `supabase_migrations.schema_migrations` history and validating the target schema. Never infer Testnet state from Mainnet or vice versa.

The Testnet project ref for this reconciliation is `jhlsjnmfpakvibuuoygx`. RUN701 was applied to that project and verified. RUN702 is a non-destructive schema assertion checkpoint.

## Mainnet-only

Mainnet-only SQL is isolated in `supabase/migrations-mainnet/` and is deliberately outside the canonical Testnet migration directory. Supabase CLI does not automatically apply this directory as part of `supabase db push`; it requires a separately reviewed, explicitly targeted Mainnet deployment procedure. Do not move Mainnet-only SQL into `supabase/migrations/`.

RUN684 is stored at `supabase/migrations-mainnet/20261211220000_run684_mainnet_atomic_pi_marketplace.sql`. It must never be applied to Testnet.

## Historical migration drift

The Testnet project has 269 recorded migration entries after RUN701, while the source archive contains historical migration files with timestamps/names that do not all match the remote history. Supabase compares migration timestamps, not semantic filenames. The 2026-12-11 auth control-plane tables already contain live rows and are in their final schema shape; therefore the destructive empty-table alignment migration must not be replayed or marked applied without a formal history reconciliation. RUN702 asserts the current final shape without modifying those records.

Before any future bulk migration deployment, export both local and remote histories, map each migration by actual schema effects, and rehearse missing migrations on a disposable PostgreSQL 17 database. Do not run a blind `supabase db push`, `migration repair`, reset, or replay.
