# Applied Mainnet migration archive

This directory preserves SQL source artifacts that were already applied to the dedicated Mainnet Supabase project and are retained for audit/reconciliation only.

- `20261211215020_run679_mainnet_policy_index_cleanup.sql` — remote Mainnet migration version `20261211215020`, applied 2026-12-11.
- This archive is not a migration directory and must not be passed to `supabase db push` or replayed against Mainnet or Testnet.
- Mainnet/Testnet migration histories remain independently authoritative. Use the canonical migration inventory and reviewed environment-specific migrations for any future schema change.
