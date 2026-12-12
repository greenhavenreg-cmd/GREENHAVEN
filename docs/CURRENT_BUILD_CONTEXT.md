# CURRENT BUILD CONTEXT — RUN691

**Current source version:** `0.338.272`  
**Current review candidate:** RUN691 (`0.338.272`)  
**Accepted user baseline:** RUN547 (`0.338.200`) — this is the accepted user baseline.

RUN691 is the current shared Testnet-first / Mainnet-gated review candidate. It is one source tree for both environments, with separate Pi Developer Portal apps, Vercel projects, Supabase projects, credentials, wallets and migration histories. The prior RUN685 Mainnet and RUN688 Testnet archives are preserved as historical source inputs. This current build context supersedes older prompts and worklogs wherever their release status conflicts with RUN691.

RUN691 repairs the withdrawal single-entrypoint regression checker so it validates the current explicit Testnet A2U settlement gate, including request/execution flags, network scope, and pre-reservation ordering. It has not been pushed, deployed, or connected to either database. The Testnet migration history and six held RUN657 migrations still require operator reconciliation, PostgreSQL 17 rehearsal and individual approval.

Inherited source history includes the RUN657 Testnet migration overlay, RUN656 relationship integrity, RUN642 social integrity and RUN645 economic hardening; see `docs/RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md`. The current Testnet migration review continues to track the six held RUN644/RUN648/RUN649/RUN650/RUN655/RUN656 items.

The project requires Node 24.15.0. Full CI, database migration reconciliation and live Testnet acceptance remain mandatory before claiming deployment readiness. Release gates remain open; Mainnet remains gated and is not approved for promotion. RUN691 is not accepted or production-certified.
