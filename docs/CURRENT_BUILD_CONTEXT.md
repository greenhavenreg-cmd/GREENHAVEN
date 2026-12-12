# CURRENT BUILD CONTEXT — RUN692

**Current source version:** `0.338.273`  
**Current review candidate:** RUN692 (`0.338.273`)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN692 is the current shared Testnet-first / Mainnet-gated review candidate. Testnet and Mainnet share one source tree, product version and feature definitions, with separate Pi Developer Portal apps, Vercel projects, Supabase projects, credentials, wallets and migration histories.

RUN692 repairs the wallet-upgrades static regression checker. It verifies all four explicit Testnet A2U flags, the HTTP 503 execution-disabled response, and that the gate runs before `createPiEarningsPayoutRequest`. The payout route and financial safeguards are unchanged. The authoritative connected Testnet repository is `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`; its pre-reconciliation head was `451e92e0495bdd451dbbcb44d2180b91da433509`. The connected GitHub App installation has repository admin and push permissions. This RUN692 synchronization corrects release-context documentation and aligns the repository's source-of-truth records; it does not imply a deployment or database mutation.

The project requires Node 24.15.0. Release gates remain open: the full 641-check prebuild, TypeScript, lint, production build, PostgreSQL 17 integration/concurrency and live Testnet acceptance remain mandatory. Mainnet remains gated and is not approved for promotion. RUN692 is not accepted or production-certified.
