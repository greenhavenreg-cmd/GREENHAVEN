# GreenHaven current source bundle — RUN673

Release: `0.338.269`  
Date: `2026-12-10`  
Candidate: RUN673 deployment-marker test isolation, building on RUN669 source fixes and RUN661 backend audit follow-up.

This archive contains the complete source tree for its designated deployment lane. The Testnet archive targets GitHub `testnet` → Vercel `greenhaven-testnet` Preview → Supabase Testnet. The Mainnet archive targets GitHub `main` → Vercel `greenhaven` Production → Supabase Mainnet. See `docs/DEPLOYMENT-TARGET-MATRIX-2026-12-10.md` for the current, read-only verified project and domain identifiers.

RUN673 isolates runtime tests from inherited `VERCEL_ENV=production` and `GHC_ENV=production` markers when they intentionally exercise in-memory test adapters. Production session durability remains fail-closed. No production session, authentication, wallet, ledger, payout, or authorization safeguard was weakened.

Release status: **source candidate only; not certified for deployment**. Node `24.15.x` is required. The available review runtime was Node `22.16.0`, so the full prebuild, typecheck, ESLint, dependency audit and Next.js build could not be certified. Do not infer deployment readiness from the focused source checks.

No GitHub push, Vercel deployment, migration application, payment, payout, wallet transfer, or environment-secret mutation is performed by this archive preparation.
