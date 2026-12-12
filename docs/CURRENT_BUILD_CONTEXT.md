# CURRENT BUILD CONTEXT — RUN692

**Current source version:** `0.338.273`  
**Current review candidate:** RUN692 (`0.338.273`)  
**Accepted user baseline:** RUN547 (`0.338.200`)

RUN692 is the current shared Testnet-first / Mainnet-gated review candidate. Testnet and Mainnet share one source tree, product version and feature definitions, with separate Pi Developer Portal apps, Vercel projects, Supabase projects, credentials, wallets and migration histories.

RUN692 repairs the wallet-upgrades static regression checker. It verifies all four explicit Testnet A2U flags, the HTTP 503 execution-disabled response, and that the gate runs before `createPiEarningsPayoutRequest`. The payout route and financial safeguards are unchanged. The connected GitHub repository's `testnet` branch is stale (head `72347e443b9d77e84e70289318b1c80c66088357`, dated 2026-11-19); the connected account reports read-only permissions, so no push was possible. No deployment or database mutation was performed.

The project requires Node 24.15.0. Release gates remain open: the full 641-check prebuild, TypeScript, lint, production build, PostgreSQL 17 integration/concurrency and live Testnet acceptance remain mandatory. Mainnet remains gated and is not approved for promotion. RUN692 is not accepted or production-certified.
