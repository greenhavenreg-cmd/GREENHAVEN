# RUN583 Worklog — Financial RPC-to-SQL Authority Trace

**Source:** RUN582, `gh-connect@0.338.224`  
**Candidate:** RUN583 review candidate; accepted baseline remains RUN547 (`0.338.200`).

## Work completed

- Expanded the six-handler RUN582 audit into explicit route → server helper → RPC → migration → table authority traces.
- Traced GHC withdrawal creation, operator status/settlement, pending reward claims, both wallet snapshot functions, Pi tip settlement, Pi earnings payout creation/history/execution/settlement and cashback A2U.
- Inspected the final relevant migration definitions for owner scoping, row locks, advisory locks, idempotency, lease fencing, provider receipt checks, wallet destination snapshots and service-role ACL declarations.
- Added `scripts/generate-run583-financial-rpc-trace.mjs`, `npm run audit:run583`, and the generator to `verify:static`.
- Added `docs/phase2/RUN583-FINANCIAL-RPC-SQL-AUTHORITY-TRACE.md` and updated the current build context and documentation index.

## Material findings

1. The mounted Wallet Summary route calls `ghc_wallet_v2_snapshot`; the pending-claim response helper calls the older `ghc_wallet_snapshot`. Their response contracts differ. Reconcile these before retiring or changing either path.
2. Multiple selected SECURITY DEFINER definitions use `SET search_path = public`. Standardize only after dependency review, schema qualification and disposable-PostgreSQL validation; no blind migration was authored.
3. Cashback A2U provider verification is performed in the server route, while the SQL settlement RPC receives a provider evidence hash and identifiers. The database cannot independently prove the hash is genuine provider evidence. Keep service-role-only and strengthen the verifiable receipt boundary before live enablement.
4. Service-role-only RPC grants and authenticated route identity are visible in source, but deployed grants, function owners, RLS state, key exposure and cross-account isolation are not proven by static inspection.
5. Pi earnings execution uses request ownership lookup plus a shared global A2U lease and a per-request lease; settlement checks the destination snapshot and provider receipt before ledger settlement.
6. A broader RLS source scan found the held Web Push worker-state table was RLS-enabled and service-role-only but lacked an explicit no-client-policy allowlist entry. Added the documented allowlist classification; no table permissions changed.
7. The economy database boundary checker expected direct AbortSignal.timeout calls at call sites even though the shared Supabase clients apply AbortSignal based on the explicit timeoutMs option. Corrected the checker to validate the actual abstraction boundary; application timeout behavior did not change.

## Validation and limitations

- `node scripts/generate-run583-financial-rpc-trace.mjs` — PASS, 53/53 source assertions.
- `node scripts/check-database-rls-coverage.mjs` — PASS, 179 tables scanned across migrations and held proposals; 38 service-managed/no-client-policy tables explicitly allowlisted.
- `node scripts/check-phase2-economy-database-boundaries.mjs` — PASS, 10/10.
- `node scripts/check-security-definer-acl.mjs` — PASS, 524 source declarations.
- Pi earnings execution / receipt fencing / shared A2U lane — PASS, 21/21 + 13/13 + 12/12; wallet authorization 27/27; cross-feature wallet reconciliation 32/32.
- `npm run verify:static` was attempted twice but exceeded the execution time limit after many earlier gates had passed; it is not claimed as a complete pass. The captured log shows RUN578 19/19, RUN582 34/34, RUN583 53/53, RUN580 and RUN581 generation, repository consistency 6/6 and documentation hygiene PASS before the timeout.
- No SQL migration was added or applied; no production database, GitHub repository or Vercel deployment was changed.
- Node 22.16.0 is below the repository's Node 24.15.0 requirement. No production build/typecheck/lint/browser acceptance is claimed until the pinned runtime and dependencies are available.

## Next programme work

Continue Phase 1 with a database catalog/privilege and RLS audit plus disposable-PostgreSQL negative tests. Then close the 10 programme phases as integrated releases rather than treating each RUN as a separate programme phase: 1) platform discovery/design system/architecture authority, 2) Home/Feed/social, 3) identity/onboarding/profile/settings, 4) wallet/payments/economy/rewards/membership, 5) commerce/Marketplace/seller tools/service transactions, 6) Communities/messaging/notifications/collaboration, 7) discovery/matching/search/recommendations, 8) ecosystem products and content verticals (events, impact, research, education, transport, hospitality, media and AI), 9) admin/governance/analytics/support/operational control plane, 10) platform-wide certification, migration and release transformation.
