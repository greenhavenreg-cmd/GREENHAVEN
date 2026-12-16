# Greenhaven dual-environment reconciliation candidate

Shared runtime baseline: Testnet branch-head snapshot. Mainnet-only paths are added where no collision exists. Mainnet and PR alternatives for conflicting paths are preserved under `.reconciliation/variants/`; they are not automatically merged.

Keep one application codebase and separate Vercel/Supabase environments: `main` for Mainnet and `testnet` for Testnet. Never commit secrets. Do not apply migrations across environments without reviewed classification and apply order.

**Not release-approved:** semantic merge of conflicts, migration policy/inventory reconciliation, Node 24.15.0 CI, typecheck/lint, production builds, Vercel deployment tests and Pi Browser tests remain outstanding. See `.reconciliation/SOURCE-PROVENANCE.json` and `CONFLICT-REGISTER.csv`.
