# RUN673 — Mainnet live-state reconciliation

Date: 2026-12-10
Baseline: 0.338.269 (RUN671 + RUN673 test fix)
Mainnet Supabase: `zvxymzwahfafeuyxvpzz` · Vercel project: `prj_65rIFM3PyVadeM85CloaK2Lm21VL`
Decision: **HOLD continues.** Schema partially installed with Mainnet guards; Production runtime not yet configured.

## 1. What changed since RUN671

RUN671 recorded an empty Mainnet database. On 2026-12-10 between 06:35 and 08:55 UTC another
session applied **123 migrations** directly to Mainnet: 75 source migrations (some combined or
modified at apply time) and 48 live-only `run672_*` migrations that add Mainnet guards, ACL
lockdowns and fixes. The live-only SQL is **not** in this repository.

Current live state (verified read-only): 102 public tables, all with RLS enabled; 287 public
functions; 0 storage buckets; 0 security advisor warnings.

The name `RUN672` is used by that live work. This package's test-harness fix has therefore been
renamed **RUN673**.

## 2. Applied in this run

- `20261210091758_run673_drop_duplicate_activity_window_deny_policy` — removed one of two
  identical deny-all policies on `ghc_activity_emission_windows` (kept the canonical source
  policy). Clears all 40 performance warnings. Verified: 1 policy remains, RLS still on.
  Source copy: `supabase/mainnet/`.

No other database, storage, Vercel environment or deployment change was made.

## 3. Reconciliation artifacts

- `supabase/mainnet/MAINNET-APPLIED-HISTORY-2026-12-10.csv` — every live migration with an MD5 of
  its applied SQL, its origin, and the source files it covers.
- `supabase/mainnet/MAINNET-REMAINING-SOURCE-MIGRATIONS-2026-12-10.csv` — all 274 source files:
  75 applied, 199 not applied, with the RUN671 decision and an overwrite-risk column.

## 4. Why the remaining 199 migrations were not applied

**36 of the 199 unapplied source files `CREATE OR REPLACE` functions that the live `run672_*`
work hardened with Mainnet guards** (withdrawals, payouts, tips, seller payouts, membership
purchase, curation rewards, GHPV settlement). Applying them as written would silently replace the
guarded live versions with the Testnet originals. They must be rewritten against the live
definitions before any of them reach Mainnet. The 9 Testnet-only files stay excluded.

## 5. Remaining work, in order

1. **Pull the live-only SQL into the repo**: `supabase link --project-ref zvxymzwahfafeuyxvpzz`
   then `supabase migration fetch`. Commit the result. Check MD5s against the applied-history CSV.
2. **Rehearse** on a Supabase development branch (replays the live history), then apply the
   remaining non-excluded migrations there, rewriting the 36 overwrite-risk files first. Run the
   advisor checks and the identity, ledger and payment test suites on the branch.
3. Apply the rehearsed set to Mainnet one migration at a time after a backup.
4. Create the private `gh-media` bucket (50 MiB) with owner-scoped, server-mediated access.
5. **Vercel Production** (owner action — credentials cannot be generated here):
   `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or publishable
   key), `SUPABASE_SERVICE_ROLE_KEY` (sensitive), `NEXT_PUBLIC_PI_CLIENT_ID`, `PI_API_KEY`
   (sensitive), cron and identity secrets. New Mainnet values only; never reuse Testnet.
6. Only after Pi Mainnet app listing and Outgoing Wallet approval: switch `PI_NETWORK=mainnet`,
   `NEXT_PUBLIC_PI_SANDBOX=false`, `GHC_ENV=production`, `PI_A2U_TESTNET_ONLY=false`.
   Until then, keep the network selectors on Testnet and do **not** point Production at the
   Mainnet database, or Testnet Pi users would be written into Mainnet tables.
7. Money-moving flags stay off until dual-control approval and provider-verified evidence.
