# GitHub Desktop branch-push guide

This archive contains two separate source roots. Do not merge their contents together.

## Testnet first

1. Open the existing `GREENHAVEN` repository in GitHub Desktop and check out `testnet`.
2. Copy the contents of the archive's `testnet/` folder into the repository root, replacing tracked files when prompted.
3. Preserve the repository's `.git` directory and your local private environment files. Do not copy `.env.local`, `.vercel`, `node_modules`, `.next`, `.cache`, or build output into the commit.
4. Review the full changed-files list. Confirm that `vercel.json` is the Testnet profile and that no Mainnet-only migration was added to the Testnet apply order.
5. Commit and push normally; never force-push. Wait for GitHub CI, the dependency audit, and the Testnet Preview deployment.

## Mainnet only after Testnet acceptance

1. Check out `main` in GitHub Desktop. The remote `main` tip currently contains an invalid merge result; the archive's `mainnet/` folder is the repaired Mainnet source candidate.
2. Copy the contents of `mainnet/` into the repository root, preserving `.git` and private environment files. Do not copy Testnet migrations or the Testnet `vercel.json`.
3. Review the changed-files list and confirm that Mainnet's root `vercel.json` uses the Mainnet deployment profile.
4. Do not push Mainnet for production acceptance until the RUN684 PostgreSQL 17 rehearsal, concurrency tests, 127 unmatched migration-history rows, `GH_PAYOUT_CONSENT_EPOCH`, and Pi Browser acceptance are resolved.
5. When approved, commit and push normally; never force-push.

## Safety rules

- Do not apply Supabase migrations from this archive.
- Do not commit real credentials, tokens, private keys, `.env.local`, or `.vercel` project state.
- Do not copy `mainnet/` into `testnet/` or vice versa.
- Review GitHub Desktop's staged diff before committing.
