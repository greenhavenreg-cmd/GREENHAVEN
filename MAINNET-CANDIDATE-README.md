# GreenHaven — Mainnet Candidate Source Package

**Package version:** `0.338.269` (RUN669 baseline)  
**Candidate label:** MAINNET-CANDIDATE-2026-12-10  
**Production domain:** `https://greenhaven-chi.vercel.app`  
**Status:** Mainnet *candidate* — **NOT production-certified / NOT APPROVED for live money movement**

---

## What this package is

This is the RUN669 source tree prepared as a **Mainnet candidate**:

- Environment template (`.env.example`) defaults to **Mainnet network identity**
  - `PI_NETWORK=mainnet`
  - `NEXT_PUBLIC_PI_SANDBOX=false`
  - `PI_ENV=production`
  - `GHC_ENV=production`
  - Public URLs pointed at `greenhaven-chi.vercel.app`
- **Every money-moving flag remains FAIL-CLOSED** (`0` / `false`)
- No Testnet unlock flags are enabled
- Dev auth remains disabled
- Safety gates in `lib/server/economy/testnet-unlock.ts` are preserved

This package is suitable to push to GitHub as a Mainnet-oriented branch. It does **not** authorize real A2U, withdrawals, or payout execution.

---

## What is still required before enabling Mainnet money paths

| Step | Status |
|------|--------|
| Pi Developer Portal Mainnet app created | Operator |
| Incoming Multisig Wallet (U2A) approved | Operator |
| Outgoing Wallet (A2U) approved + funded | Operator |
| ≥5 provider-verified Testnet A2U receipts archived | Operator |
| Dedicated Mainnet Supabase project provisioned | Operator (current Mainnet project has 0 migrations / 0 tables) |
| All Production secrets generated (never reuse Testnet) | Operator |
| Remaining held Testnet migrations accepted (RUN644, 648–650, 655, 656) | Recommended before Mainnet bootstrap |
| Node 24.15.x full typecheck + production build | Outstanding |
| Fresh `npm audit` + critical/high remediation | Outstanding |
| Operator dual-control sign-off to flip execution flags | Required |

---

## Fail-closed flags (must stay OFF until approvals)

```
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

## Vercel Production env (already applied 2026-12-10)

Safe Production variables were created on the `greenhaven` Vercel project:

- Public URLs → `https://greenhaven-chi.vercel.app`
- Network still fenced to Testnet on the live Production environment until you explicitly promote
- All execution flags OFF

To align the live Vercel Production environment with this Mainnet-candidate template (network identity only, execution still OFF), update these keys in the Vercel dashboard (Production target) **after** Pi Mainnet app + wallet approvals exist:

- `PI_NETWORK` → `mainnet`
- `NEXT_PUBLIC_PI_SANDBOX` → `false`
- `PI_A2U_TESTNET_ONLY` → `false`
- `GHC_ENV` → `production`

Do **not** enable any execution flags at the same time.

---

## How to push to GitHub

1. Extract / clone this candidate into a working tree that contains the full source (app, components, lib, supabase, scripts, docs).
2. Replace or merge the updated files:
   - `.env.example`
   - `MAINNET-CANDIDATE-README.md` (this file)
   - `README.md` status header (if updated)
3. Create a branch, e.g. `mainnet-candidate` or `release/mainnet-candidate-0.338.269`.
4. Commit with a clear message that this is a Mainnet *candidate*, not a certified production release.
5. Push. Do **not** enable Production deployment of money paths until the checklist above is complete.

Example:

```bash
git checkout -b mainnet-candidate
git add .env.example MAINNET-CANDIDATE-README.md README.md
git commit -m "chore: Mainnet candidate template (network defaults, fail-closed execution)

- PI_NETWORK=mainnet / NEXT_PUBLIC_PI_SANDBOX=false in .env.example
- All A2U, withdrawal, and payout execution flags remain OFF
- Production domain wired to greenhaven-chi.vercel.app
- NOT production-certified; requires Pi wallet approvals before enablement"
git push -u origin mainnet-candidate
```

---

## Explicit non-claims

- This package does **not** prove Mainnet readiness.
- Source PASS ≠ blockchain paid.
- Network identity defaults ≠ authorized money movement.
- RUN547 remains the accepted user baseline until you explicitly approve a newer release.
- No Mainnet migration, wallet funding, or payout enablement was performed in preparing this candidate.

---

## Related project docs

- `docs/PI_A2U_OFFICIAL_COMPLIANCE_CHECKLIST.md`
- `docs/PI-A2U-REQUIREMENTS-AND-NEXT-STEPS-2026-11-15.md`
- `supabase/MAINNET_RECONCILIATION_GUIDE.md`
- `docs/testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md`
- `docs/RUN660-COMPREHENSIVE-PROJECT-AUDIT-2026-12-09.md`
- `docs/RUN661-COMPREHENSIVE-AUDIT-FOLLOW-UP-2026-12-09.md`
- `docs/backend/RUN669-SOCIAL-OUTBOX-RESULT-NARROWING-2026-12-09.md`
