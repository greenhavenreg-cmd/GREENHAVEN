# CURRENT BUILD CONTEXT — RUN692

**Current source version:** `0.338.273`  
**Current review candidate:** RUN692 (`0.338.273`)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN692 is the current shared Testnet-first / Mainnet-gated review candidate. Testnet and Mainnet share one source tree, product version and feature definitions, with separate Pi Developer Portal apps, Vercel projects, Supabase projects, credentials, wallets and migration histories.

RUN692 repairs the wallet-upgrades static regression checker. It verifies all four explicit Testnet A2U flags, the HTTP 503 execution-disabled response, and that the gate runs before `createPiEarningsPayoutRequest`. The payout route and financial safeguards are unchanged. The authoritative connected Testnet repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`; its pre-reconciliation head was `451e92e0495bdd451dbbcb44d2180b91da433509`. The connected GitHub App installation has repository admin and push permissions. This RUN692 synchronization corrects release-context documentation and aligns the repository's source-of-truth records; it does not imply a deployment or database mutation.

The project requires Node 24.15.0. On GitHub Testnet commit `8bdd02f98ad585a6d825877fa7adbcc8fb0fd52f`, static verification, database RLS coverage, SECURITY DEFINER ACL, Node 24 typecheck, lint, production safety scan, all 641 prebuild checks and the Next.js production build passed. A Vercel Preview build for earlier commit `94defa8c505e097f5ced0121400dc6d5c2badea3` was created automatically but failed at prebuild check 23/641 because the RUN578 checker still expected outdated release-gate wording. That checker was corrected in commit `53389d5c07778d731f31a6cef63100102f395559`, whose GitHub CI passed the full 641-check prebuild and Next.js production build. Vercel then refused a fresh deployment because the team exceeded the free daily deployment-creation limit (over 100; retry window 24 hours); no successful Preview is currently available. PostgreSQL 17 integration/concurrency and live Testnet, browser/device and Pi Browser acceptance remain outstanding. Mainnet remains gated and is not approved for promotion. RUN692 remains a review candidate, not accepted or production-certified.

**Historical-record precedence:** This file is the authoritative current build context for this source candidate. Earlier prompts, conversation summaries, archived build notes, historical source-of-truth snapshots and older upgrade worklogs are historical records only; they are superseded wherever they conflict with this current build context and the current `docs/SOURCE_OF_TRUTH.md`. They must not be treated as instructions to restore an older version, release status, environment boundary or implementation decision.

This current build context explicitly supersedes historical prompts/worklogs for release and implementation decisions.
