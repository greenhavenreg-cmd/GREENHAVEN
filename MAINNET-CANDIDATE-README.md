> **Inventory supersession notice — 17 December 2026:** This document preserves earlier RUN684-era Mainnet candidate context. Its historical migration counts and source-match totals below are superseded by `DUAL-ENVIRONMENT-RECONCILIATION-REPORT.md` and `supabase/MAINNET-MIGRATION-PLAN-RUN684.json`. The 16 December snapshot records 137 Mainnet history rows, 10 exact source mappings, 127 unmatched rows, 11 isolated Mainnet-only source files, and RUN684 still held for rehearsal/approval. Do not use older counts below as current release evidence.

# RUN684 — Dedicated Pi Mainnet source candidate

RUN684 extends the supplied RUN683 archive with a Mainnet-specific environment contract, an explicitly classified Mainnet-only atomic Pi marketplace reservation migration, Mainnet order/payment/listing enforcement, a Pi-first wallet surface, and screen-level redesign work based on the supplied mobile preview recording.

**Important:** This remains a shared source repository with historical Testnet code and migrations. The Mainnet deployment must use its own Pi Developer Portal app, Vercel project, Supabase project, credentials, Storage and migration history. The root `.env.example` remains the Testnet project template; the Mainnet project uses `config/mainnet.env.example`. Do not copy Testnet values into Mainnet.

The live Mainnet migration history contains 126 rows; only two rows currently map to exact source migrations in this archive. 124 rows remain unmatched. The migration release is blocked until the source-to-live mapping is complete. No SQL was applied. The RUN684 Mainnet-only migration is explicitly excluded from Testnet apply order.

See `docs/releases/RUN684-MAINNET-INDEPENDENCE-ATOMIC-CHECKOUT-AND-SCREEN-REDESIGN-2026-12-11.md` and `supabase/MAINNET-MIGRATION-PLAN-RUN684.json`.

---

# RUN677 user-experience addendum (2026-12-11)

RUN677 is now layered on this RUN676 Mainnet source candidate. It adds 30 presentation refinements across the feed, discovery, profiles, messaging, communities, marketplace, wallet, rewards, membership, onboarding, typography, navigation, cards, forms, dialogs, responsive spacing and accessibility. It does not change authentication, APIs, database schema, migrations, wallet authority, payments or financial execution flags. See `docs/releases/RUN677-USER-EXPERIENCE-ELITE-UPGRADE-2026-12-11.md`.

The RUN677 tree remains local only: GitHub `main` and Vercel Production have not been updated. Full Node 24.15.x build/typecheck/lint and Pi Browser/device acceptance remain release gates.

---

# GreenHaven — Mainnet Candidate Source Package

**Package version:** `0.338.269` (release contracts intentionally unchanged)  
**Source reconciliation:** RUN676 (2026-12-11), incorporating RUN675 Premium System V3 and the latest Mainnet auth-control-plane source  
**Production domain:** `https://greenhaven-mauve.vercel.app` (verified on Vercel project `greenhaven`)  
**Status:** Mainnet candidate — **NOT production-certified / NOT APPROVED for live money movement**

**Mainnet Supabase target:** `zvxymzwahfafeuyxvpzz` (`eu-west-1`, PostgreSQL `17.12.0.002`).  
**Live migration history:** 126 rows; latest version `20261211164113`.  
**Live public schema:** 104 base tables; all 104 have RLS enabled; zero public tables without RLS.  
**Auth control plane:** `gh_security_rate_limit_buckets` and `gh_security_events` are present. Their functions use `search_path=pg_catalog, public`, and EXECUTE is granted to `service_role` only. The two source migrations are included in this package but are already applied to Mainnet; **do not replay them**.  
**Storage:** zero buckets currently exist. `GH_MEDIA_BUCKET=gh-media` is only a configured name; the private bucket and its owner-scoped policies are not yet provisioned.

## Source and GitHub reconciliation

- The attached RUN675 archive contained 274 migration files and did not contain the two Mainnet auth-control-plane migrations.
- GitHub branch `fix/mainnet-auth-completion-2026-12-11` is 22 commits ahead of `main` and zero commits behind it. It contains the two Mainnet auth migrations, auth-route policy/check updates and the regenerated 276-file migration inventory.
- GitHub `main` currently points to `bef589ae6aa2503e797556c48b3e3cce90d073f4`. Its latest Vercel Production build failed at `scripts/check-project-truth.mjs` because the migration files and generated inventory were out of sync (275 SQL files on disk versus a 274-file manifest at that commit). The branch check currently visible is `Vercel – greenhaven-testnet` success; it is not a Mainnet Production build or Pi Browser acceptance.
- This reconciled source tree now includes 276 SQL migrations, the Mainnet auth-control-plane source, the updated route-policy/authentication contracts, and the RUN675 experience changes. `scripts/check-project-truth.mjs` passes locally against this 276-file tree.
- The uploaded RUN675 source UI is not yet present on GitHub `main`. GitHub `main` and this reconciled local source package are therefore **not yet byte-for-byte identical**. Do not claim synchronization until the reconciled source is committed to GitHub and compared again.

## Mainnet security posture — read-only verification

- All 104 public base tables have RLS enabled.
- The three informational `rls_enabled_no_policy` advisor findings concern `gh_company_revenue_events`, `gh_security_events` and `gh_security_rate_limit_buckets`. The two auth control-plane tables deny direct `anon` and `authenticated` SELECT/INSERT; the service role has the expected table access. These are intentional server-only tables, not missing public policies.
- `gh_security_rate_limit_consume` and `gh_security_event_append` deny EXECUTE to `anon` and `authenticated`, grant EXECUTE to `service_role`, and pin `search_path=pg_catalog, public`.
- No Mainnet storage bucket exists yet. Do not create a public bucket or broad client storage policy.

## Vercel Production status — read-only verification

- Project: `greenhaven` (`prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti`), linked to `greenhavenreg-cmd/GREENHAVEN`.
- Production domain `greenhaven-mauve.vercel.app` is verified.
- Project Node runtime: `24.x`.
- Latest Production deployment is `ERROR` on `main` commit `bef589ae6aa2503e797556c48b3e3cce90d073f4`.
- Build stopped at prebuild check 133/628: generated migration inventory drift. The failure reports drift in `docs/MIGRATION_CHECKLIST.md`, `VERIFIED_MANIFEST.txt`, `MIGRATION-SOURCE-MANIFEST.csv` and `supabase/TESTNET_APPLY_ORDER.md`.
- The preceding READY Production deployment used commit `120337048f65149e7fde220caa39a7b1b2806f53`; it predates the current Mainnet auth-control-plane commit.
- The Production environment contains 56 variables. Mainnet Supabase URL/service-role key names and Pi Mainnet key/client-ID names are present and scoped to Production. Secret values were not decrypted or exposed.
- Safe Production selectors are confirmed: `PI_NETWORK=mainnet`, `NEXT_PUBLIC_PI_SANDBOX=false`, `PI_ENV=production`, `GHC_ENV=production`, and `PI_A2U_TESTNET_ONLY=false`.
- All observed money-moving controls remain fail-closed: A2U, payout request/execution/auto-execution, GHC withdrawal, GHC Buy-with-Pi, activity rewards, referral settlement, registration bonus, curation redistribution, tips and Paystack live transfers are disabled.

## Required completion gates

1. Integrate this reconciled source tree with GitHub `main`; preserve the 22-commit Mainnet auth branch and the RUN675 UI changes. Re-run the project-truth and full prebuild checks on the resulting commit.
2. Run Node `24.15.x` full typecheck, lint, dependency audit and Next.js Production build. The current local environment is Node `22.16.0` without installed dependencies; focused checks only are certified here.
3. Reconcile all Mainnet migration source/history mappings. Never replay the two auth migrations already recorded as `20261211030857` and `20261211164113`; do not run bulk `supabase db push`.
4. Provision private `gh-media` only after the complete storage-object policy and signed-upload/authorized-delivery plan passes review and owner-isolation tests.
5. After GitHub source synchronization, obtain a successful Vercel **Production** deployment and verify Pi Browser authentication, session durability, route protection and storage behavior.
6. Keep A2U, withdrawals, GHC payouts, reward/referral settlement, Buy-with-Pi and Paystack live transfers disabled until provider approvals, wallet funding, receipt evidence, reconciliation and dual-control sign-off are complete.

## Actions not performed in RUN676

- No Supabase migration or SQL mutation.
- No storage bucket or storage policy created.
- No Vercel environment variable changed.
- No GitHub branch moved, commit pushed or pull request merged.
- No Vercel deployment created or promoted.
- No Pi payment, wallet transfer, GHC mint, payout, settlement or backfill executed.

**Decision:** Source reconciliation candidate; production build currently blocked on GitHub `main` inventory drift; Mainnet remains **NOT APPROVED** for live money movement.
