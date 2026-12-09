# RUN667 — Comprehensive backend source review

**Source baseline:** `GREENHAVEN-0_338_269-RUN666-BACKEND-AUDIT-HARDENING-2026-12-09.zip`  
**Application version:** `0.338.269`  
**Review date:** 2026-12-09  
**Review scope:** all 334 Next.js API route files; server-side libraries and privileged RPC adapters; payment, wallet and ledger boundaries; rate-limit and timeout contracts; notification and domain-outbox workers; 274 canonical Supabase migration files; held SQL proposals; RLS and `SECURITY DEFINER` source checks; release verification and migration-audit tooling.

## Executive decision

The RUN666 backend hardening remains internally consistent under the available static and contract suites. This follow-up found one additional tooling defect: the migration structural audit generator wrote to a historical, date-stamped report path while embedding a hard-coded 2026-11-09 date and source version 0.338.13. Running it could silently replace the historical report with fresh counts presented as old evidence. The documentation hygiene gate also rejected the new RUN666 report because the current report had not been registered in its allowlist/index.

Both documentation/audit-tooling issues are corrected in RUN667. The generator now writes date-stamped artifacts under `docs/backend/`, records the actual package version and current UTC date, and leaves historical reports untouched. The documentation gate and index now explicitly recognize the current backend audit reports.

This is a **source-level backend review candidate**, not a claim of production readiness. Live Testnet catalog state, actual migration application, full Node 24 build/typecheck, dependency vulnerability status, and real-device runtime behaviour remain unverified.

## Full backend source inventory

| Surface | Observed source result | Interpretation |
|---|---:|---|
| Next.js API route files | 334 | All route files included in the static inventory |
| Mutating API route files | 218 | POST/PUT/PATCH/DELETE handlers identified |
| Mutating routes with explicit rate-limit references | 212/218 | Six reviewed exceptions are documented below |
| Mutating routes with a declared domain owner | 218/218 | Ownership contract check passed |
| Direct API-route upstream `fetch` calls | 87/87 | All have finite timeout contracts |
| Canonical Supabase migration files | 274 | Local source count only; not applied-state evidence |
| Table names with explicit RLS enablement in source | 202 | Includes held proposal sources; not deployed catalog proof |
| Tables with policy definitions in source | 150 | Policy correctness still requires semantic/live review |
| Service-managed tables without client policies | 52 | Explicitly allowlisted for service/operator-only review |
| Parsed `SECURITY DEFINER` declarations | 609 | Each has `SET search_path` and matching PUBLIC execute revoke evidence in source |
| Text files in secret-pattern scan | 3,525 | Zero potential secret values detected by the repository scanner |

The migration structural scanner reports 613 raw `SECURITY DEFINER` tokens. The SQL-aware checker strips comments and identifies 609 function declarations. The difference is consistent with comment/text matches; the raw token count must not be treated as a function count.

The static RLS inventory is a source-analysis aid. It does not prove effective grants, policy predicates, ownership, bypass-RLS behaviour, overload-specific ACL equivalence, or the deployed state of either Supabase project. The 52 service-managed tables are not automatically defects: their client access is intentionally withheld and must be verified against the service-role access paths and least-privilege grants.

## Rate-limit exceptions reviewed

The six mutating route files without a local rate-limit reference are:

1. `app/api/economy/earnings/withdrawals/process/route.ts` — execution remains behind explicit execution/auto-execution approvals and delegates to a worker with a durable per-user limit.
2. `app/api/economy/ledger/credit/route.ts` — policy-locked and rejects manual ledger credit.
3. `app/api/field/session/route.ts` — DELETE returns 405 and does not mutate session state.
4. `app/api/field/unlock/route.ts` — retired endpoint returns 410.
5. `app/api/messaging/calls/intent/route.ts` — retired legacy endpoint returns 410.
6. `app/api/webhooks/paystack/route.ts` — provider HMAC authentication, bounded request parsing and idempotent event reconciliation are the primary controls; webhook retry handling must remain compatible with provider delivery.

These exceptions should be revisited whenever their route behaviour changes. A route-level rate-limit count is not a substitute for abuse analysis or provider-specific controls.

## Verification executed

The following commands/checks were run against the extracted RUN666 source:

- `check-run660-project-hardening.mjs`: 18/18.
- `check-run661-stale-hold-boundary.mjs`: 10/10.
- `check-run664-notification-push-request-hardening.mjs`: 7/7.
- `check-run665-report-intake-fail-closed.mjs`: 6/6.
- `check-run666-backend-audit.mjs`: 11/11.
- `check-api-upstream-timeouts.mjs`: 87/87.
- `check-database-rls-coverage.mjs`: passed, with the limitations above.
- `check-security-definer-acl.mjs`: 609 declarations passed source checks.
- `check-secret-patterns.mjs`: 3,525 text files scanned; zero potential secret values.
- `check-phase2-mutating-rate-limits.mjs`: completed; six exceptions listed above.
- `check-run618-operator-mutation-throttles.mjs`: 18/18.
- `check-run657-payout-execution-defaults.mjs`: 7/7.
- `check-run655-atomic-domain-outbox-producers.mjs`: 48/48.
- `check-run654-domain-outbox-dispatch.mjs`: 30/30.
- `check-run653-service-event-recovery.mjs`: 16/16.
- `check-run582-financial-boundary-audit.mjs`: 34/34.
- The broad `verify:static` chain progressed through its backend, domain, financial, marketplace, messaging, community, productivity and UI contract checks, then exposed the documentation hygiene issue corrected by this run.

RUN667 adds a regression contract for the migration-audit generator, documentation allowlist/index, report limitations, Testnet payout defaults and registration in the release verification gates.

## Remaining acceptance gates

### Runtime and supply chain

- Project runtime is pinned to Node `24.15.0`; the available environment was Node `22.16.0`.
- A complete dependency installation was not available in this environment. Therefore full ESLint, TypeScript typecheck, Next.js production build, and browser/runtime tests are not certified.
- No fresh registry-backed `npm audit` was completed. Previously recorded dependency advisories require a current lockfile-backed audit and controlled version remediation; do not assume they are resolved.

### Supabase and PostgreSQL

- The connected Supabase project listing exposes `jhlsjnmfpakvibuuoygx` as `greenhavenreg-cmd's Project`, region `eu-west-1`, PostgreSQL `17.12`, but the project name does not establish whether it is Testnet or Mainnet.
- No database migration was applied. No database query, advisor execution, migration-history read, DDL, migration apply/repair, or Edge Function deployment was performed in this review.
- The six held migrations previously identified for database acceptance remain an outstanding Testnet gate. Source files and local checks do not establish that they were applied.
- No local `psql`, `pg_isready`, Docker or Supabase CLI binary was available for disposable PostgreSQL 17 rehearsal in this environment.
- Before any database action, confirm the exact Testnet project reference, then run read-only `get_issues` security/performance/health checks, catalog queries and migration-history reconciliation. Rehearse on disposable PostgreSQL 17 before preparing a separately approved Testnet migration plan.

### Financial safety and deployment

- `PI_NETWORK=testnet` and `NEXT_PUBLIC_PI_SANDBOX=true` remain in the Testnet profile.
- `PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false`, `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false`, and `PI_EARNINGS_AUTO_EXECUTE=false` remain explicit fail-closed defaults.
- No wallet, ledger, payout, membership, payment or user record was modified.
- No GitHub push, Vercel deployment, Mainnet operation or migration was performed.

## Release recommendation

Accept RUN667 as a source-level backend review and tooling-hardening candidate only. Do not label the backend production-certified until Node 24.15.0 build/typecheck/lint, a fresh dependency audit, confirmed Testnet live catalog/advisor checks, migration reconciliation and PostgreSQL 17 rehearsal, then Testnet runtime and multi-account acceptance have passed.
