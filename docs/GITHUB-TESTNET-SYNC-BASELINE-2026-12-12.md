# GitHub Testnet synchronization baseline — 12 December 2026

- Repository: `greenhavenreg-cmd/GREENHAVEN`
- Target branch: `testnet`
- Observed branch head: `72ad3595dac99e036d519ab8a5a0ab49ceec766f`
- Observed branch tree: `75eb90f26e1bbc381d7f36ee5f1d992dde2ffab2`
- Source package version: `0.338.282`
- Canonical local baseline archive: `GREENHAVEN-0.338.282-RUN703-TESTNET-STATS-MIGRATION-RECONCILED-2026-12-12.zip`

The GitHub branch tree contains 278 migration files across the shared Testnet directory and isolated Mainnet directory; the local source candidate contains 279 Testnet migrations plus one isolated Mainnet migration (280 combined). The local candidate adds the membership-statistics migration and associated route/components/checks, which are not present in the observed GitHub tree. This archive includes additional local reconciliation changes and must be reviewed as a delta against the exact branch head before committing.

No GitHub ref was moved, no commit was created remotely, and no Vercel deployment was performed during this local repair pass. This report deliberately does not claim remote synchronization is complete. The user can apply the finished archive/delta through GitHub Desktop after local validation; do not replace the branch or force-push.
