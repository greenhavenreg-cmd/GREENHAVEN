# GreenHaven Mainnet release boundary — RUN684

This directory is the canonical deployment contract for the dedicated Mainnet project. Copy its `.env.example` to the Mainnet project's environment template; do not use the repository-root `.env.example`, which remains Testnet-fenced for the separate Testnet project.

**Mainnet project resources must be independently provisioned:**
- A separately registered Pi Developer Portal Mainnet app.
- A dedicated Vercel Production project and Mainnet domain.
- The dedicated Mainnet Supabase project `zvxymzwahfafeuyxvpzz`.
- New Mainnet-only credentials and private Storage configuration.
- Independent backup and migration history.

The app source is shared in this repository. The migration source history is not yet safe to prune into a smaller Mainnet-only SQL folder: the live Mainnet database has 126 migration-history rows, only two are mapped to exact source files in this package, and 124 remain unmatched. The complete source review is in `migration-review.csv`; all 277 SQL files are individually classified in the canonical manifest. Never apply the entire directory or run `supabase db push`.

`20261211220000_run684_mainnet_atomic_pi_marketplace.sql` is classified `MAINNET_ONLY`, is not applied, and is excluded from the Testnet apply order. It returns `VARIANT_CHECKOUT_NOT_READY` when the optional variant reservation RPC is absent. It requires PostgreSQL 17 rehearsal, concurrency testing and explicit approval.

This is a Mainnet deployment boundary, not proof of production readiness. Do not promote until the source/history mapping, typecheck, lint, production build, SQL rehearsal, Pi Browser tests and Portal review pass.
