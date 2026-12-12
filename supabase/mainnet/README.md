# GreenHaven Mainnet database boundary

This folder defines the Mainnet migration and database release boundary. It is **not**
a second copy of the Supabase schema and it does not authorize applying migrations.

## Mandatory separation

- Mainnet has its own Pi Developer Portal app registered as **Pi Mainnet**. Pi network
  selection is immutable; it cannot be switched from a Testnet app.
- Mainnet has its own Vercel project, Production-only deployment target, production
  domain, environment variables and secret set.
- Mainnet has its own Supabase project, database, Storage buckets, service-role key,
  JWT configuration, backups and migration history.
- Testnet has separate equivalents. Never reuse Testnet credentials, database URLs,
  wallet keys, app identifiers, or migration history in Mainnet.

## Migration rule

`../MAINNET-MIGRATION-REVIEW-RUN676-2026-12-11.csv` is a review overlay, not an
execution plan. A row marked `MAINNET_REVIEW_REQUIRED_NOT_APPROVED` is not approved
for execution. Rows marked `EXCLUDE_FROM_MAINNET_CANDIDATE` must never be run on
Mainnet. Applied migrations must be reconciled with the live Mainnet database before
any candidate is approved. Never replay an applied migration or blindly run the
entire `supabase/migrations` directory against Mainnet.

No migration is applied by this repository's build, deployment, or verification
scripts. Production database changes require a separately reviewed, rehearsed,
backed-up and explicitly authorized operator release.
