# GreenHaven — Mainnet Candidate Source Package

**Package version:** `0.338.269` (RUN669 baseline)  
**Candidate label:** MAINNET-CANDIDATE-2026-12-10  
**Production domain:** `https://greenhaven-mauve.vercel.app`  
**Status:** Mainnet *candidate* — **NOT production-certified / NOT APPROVED for live money movement**

**Current Mainnet Supabase target:** `zvxymzwahfafeuyxvpzz` (`https://zvxymzwahfafeuyxvpzz.supabase.co`, `eu-west-1`, PostgreSQL 17.12).  
**Latest Mainnet reconciliation:** `docs/backend/RUN673-MAINNET-LIVE-RECONCILIATION-2026-12-10.md` (124 live migration records; 102 public tables, all with RLS; 199 source migrations remain unapplied; 36 overwrite-risk functions require rewrite)  
**Per-file Mainnet migration overlay:** `supabase/MAINNET-MIGRATION-REVIEW-RUN671-2026-12-10.csv`


**Latest review patch:** RUN673 isolates the RUN440 session-rotation regression from inherited Vercel production markers (the same fix RUN670 applied to RUN441) and adds a guard so every `NODE_ENV=test` runtime test clears `VERCEL_ENV`/`GHC_ENV`. Test-harness only; no production safeguard changed and no Mainnet blocker cleared. See `docs/backend/RUN673-VERCEL-SESSION-ROTATION-TEST-ISOLATION-2026-12-10.md`.

---

## Build contract (RUN449)

The root `.env.example` **must remain Testnet-sandbox and fail-closed**.  
RUN449 (`scripts/check-run449-env-template-restoration.mjs`) asserts:

- `PI_NETWORK=testnet`
- `NEXT_PUBLIC_PI_SANDBOX=true`
- `PI_A2U_ENABLED=0` (and other payout flags disabled)
- Privileged credential placeholders blank
- Activation profile lives only in `config/testnet-payments.env.example` (Preview-only)

**Do not put Mainnet network defaults in the root `.env.example`.**  
Doing so fails prebuild (exactly the failure seen on Vercel).

---

## Where Mainnet configuration lives

| File | Role |
|------|------|
| `.env.example` | Canonical **Testnet-fenced** root template (RUN449 / CI / prebuild) |
| `config/testnet-payments.env.example` | Testnet Preview activation profile only — never Production |
| `config/mainnet.env.example` | **Mainnet candidate profile** — network identity + fail-closed execution |

Copy values from `config/mainnet.env.example` into **Vercel Production** only after the checklist below is complete.

---

## Mainnet network identity (from `config/mainnet.env.example`)

```text
PI_NETWORK=mainnet
NEXT_PUBLIC_PI_SANDBOX=false
PI_ENV=production
GHC_ENV=production
PI_A2U_TESTNET_ONLY=false
NEXT_PUBLIC_APP_URL=https://greenhaven-mauve.vercel.app
NEXT_PUBLIC_SITE_URL=https://greenhaven-mauve.vercel.app
```

## Fail-closed flags (must stay OFF until approvals)

```text
PI_A2U_ENABLED=0
PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0
PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0
PI_EARNINGS_AUTO_EXECUTE=false
PI_EARNINGS_ADAPTERS_ENABLED=0
GHC_WITHDRAWALS_ENABLED=false
GHC_BUY_WITH_PI_ENABLED=false
GHC_ACTIVITY_REWARDS_ENABLED=0
GHC_REFERRAL_SETTLEMENT_ENABLED=0
GHC_REGISTRATION_BONUS_ENABLED=0
GHC_CURATION_REDISTRIBUTE_ENABLED=0
GHC_TIPS_ENABLED=false
GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false
PAYSTACK_TRANSFERS_ENABLED=false
PAYSTACK_LIVE_TRANSFERS_APPROVED=false
GHC_ALLOW_DEV_AUTH=false
NEXT_PUBLIC_GHC_TESTNET_UNLOCK=false
```

---

## Current Mainnet database state — RUN673 (2026-12-10)

The Mainnet database is **partially populated, not empty and not fully migrated**. The live reconciliation records 124 migration-history rows, 102 public tables (all with RLS), 287 public functions and no storage buckets. Of 274 source migration files, 75 are source-derived/covered, 199 remain unapplied, and 9 Testnet-only files are excluded. Thirty-six unapplied migrations could overwrite live Mainnet-hardened functions and must be rewritten after the live-only SQL is recovered. Do not run a bulk migration push.

## What is still required before enabling Mainnet money paths

| Step | Status |
|------|--------|
| Pi Developer Portal Mainnet app created | Operator |
| Incoming Multisig Wallet (U2A) approved | Operator |
| Outgoing Wallet (A2U) approved + funded | Operator |
| ≥5 provider-verified Testnet A2U receipts archived | Operator |
| Dedicated Mainnet Supabase project provisioned | Partially complete: 124 live migration records, 102 public tables with RLS; 199 source migrations remain unapplied, 36 can overwrite live Mainnet safeguards if applied unchanged; 0 storage buckets |
| All Production secrets generated (never reuse Testnet) | Operator |
| Remaining held Testnet migrations accepted (RUN644, 648–650, 655, 656) | Recommended |
| Node 24.15.x full typecheck + production build | Outstanding |
| Fresh `npm audit` + critical/high remediation | Outstanding |
| Operator dual-control sign-off to flip execution flags | Required |

---

## How to push to GitHub

```bash
unzip GREENHAVEN-0.338.269-MAINNET-CANDIDATE-FULL-2026-12-10.zip -d greenhaven
cd greenhaven
git checkout -b mainnet-candidate
git add .
git commit -m "chore: Mainnet candidate 0.338.269

- Root .env.example remains Testnet-fenced (RUN449 contract)
- config/mainnet.env.example added for Mainnet network identity
- All A2U/withdrawal/payout execution flags remain OFF
- Production domain: greenhaven-mauve.vercel.app
- NOT production-certified"
git push -u origin mainnet-candidate
```

---

## Explicit non-claims

- This package does **not** prove Mainnet readiness.
- Root `.env.example` stays Testnet by design so CI/prebuild pass.
- Network identity in `config/mainnet.env.example` ≠ authorized money movement.
- RUN547 remains the accepted user baseline until you explicitly approve a newer release.
