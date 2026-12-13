# RUN666 — Backend audit and hardening report

**Source baseline:** `GREENHAVEN-0_338_269-RUN663-EXPERIENCE-QUALITY-INTERACTION-ACCEPTANCE-2026-12-09.zip`  
**Application version:** `0.338.269`  
**Audit date:** 2026-12-09  
**Scope:** API route layer, server-side services, privileged RPC transport, payment/ledger boundaries, Supabase migration source, RLS and function ACL source checks, notification worker, rate-limit coverage, release/runtime constraints.

## Executive result

The source audit found and corrected several backend reliability and security weaknesses. The changes are source-level only. They do not prove that the currently deployed Testnet database has the same schema, grants, policies, functions, or migration history.

No migration was added, edited, applied, repaired, or marked as applied. No wallet, payment, payout, membership, or user data was changed. Testnet payout request, execution, and auto-execution gates remain disabled. No GitHub push or deployment was performed.

## Findings corrected

### 1. Transfer RPC timeout semantics

`rpcExecuteTransfer` used the central Supabase RPC transport with a finite 12-second timeout, but then mapped every transport failure to a generic server-unavailable response. The central transport reports `SUPABASE_RPC_TIMEOUT`, so the reconciliation-safe `NETWORK_TIMEOUT` path was not reached.

**Fix:** explicitly map the central timeout code to `NETWORK_TIMEOUT`; retain the original reference/idempotency identity and generic handling for other upstream failures. Do not expose database/provider error bodies.

### 2. Privileged creator-reward operator-key verification

Creator reward funding and settlement had their own raw `timingSafeEqual` checks. Although they required a 32-byte key, their comparison logic was inconsistent with the platform's fixed-size digest verifier.

**Fix:** both routes now use the shared dedicated `GHC_CREATOR_REWARD_OPERATOR_KEY` verifier. It enforces the 32-byte minimum and compares fixed-size SHA-256 digests. The revenue summary regression check now verifies the dedicated admin-key contract rather than stale inline-comparison code.

### 3. Unbounded upstream request time

A source scan found 27 direct API-route `fetch` calls without an explicit finite timeout. These included financial RPCs, payout reconciliation, creator tips, account export/lifecycle, relationship reads/writes, social archive operations, and payment fulfilment.

**Fix:** all 27 calls now have a 15-second abort timeout. The repository-wide API timeout regression scanner covers all 87 direct `fetch` calls across API route files and requires an explicit timeout contract.

### 4. Push-worker body buffering and secret comparison

The Supabase notification push worker previously called `request.text()` and only checked the length after the complete body had already been buffered. This did not provide a true streaming request-size ceiling.

**Fix:** the worker now rejects excessive declared content length, streams at most 2 KiB, cancels the stream on overflow, decodes strict UTF-8, and parses only after the byte bound is satisfied. Worker-secret comparison now hashes both inputs to fixed-size SHA-256 digests before comparison and measures the configured secret length in bytes.

### 5. Report intake false-success response

`POST /api/reports` could return `ok: true` and describe a report as recorded locally/offline when there was no local persistence implementation or when the durable database write failed. That could mislead the user into believing a report had been stored.

**Fix:** report intake now uses durable fail-closed per-user rate limiting and returns a non-cacheable retryable `503` when the database or durable write is unavailable. It only reports success after the durable insert succeeds.

### 6. Privileged mutation throttling

Added durable fail-closed rate limits to the creator publishing worker, scheduled messaging worker, evidence scanner callback, field-admin evidence mutations, membership expiry/renewal operations, GHPV settlement, and verification review mutations.

The API mutation inventory now reports 212 of 218 mutating route files with an explicit rate-limit reference. The six remaining files were reviewed as exceptions rather than silently treated as safe:

- Withdrawal `process` is gated by explicit execution/auto-execution flags and delegates to the dedicated worker, which has a per-user durable fail-closed limit.
- Manual ledger credit is policy-locked and always rejects.
- Field session `DELETE` returns 405; it is not a state-changing operation.
- Field unlock is retired (410).
- Legacy call intent is retired (410).
- Paystack webhook is authenticated by provider HMAC signature, bounded before parsing, and reconciled through an idempotent event key.

## Source audit inventory

| Area | Source-level result |
|---|---:|
| Next.js API route files | 334 |
| Direct API-route `fetch` calls with finite timeout contracts | 87/87 |
| Mutating route files with explicit rate-limit reference | 212/218; six reviewed exceptions above |
| Mutating API routes with one declared domain owner | 218/218 |
| Canonical Supabase migration files | 274 |
| Executable GreenHaven table names in migration source | 184 (database-contract checker) |
| Tables with explicit RLS enablement in static source audit | 202 names including held proposals |
| Tables with policy definitions | 150 |
| Service-managed/no-client-policy tables with explicit allowlist rationale | 52 |
| Parsed `SECURITY DEFINER` declarations with `SET search_path` and PUBLIC execute revoke evidence | 609 |

The raw migration structural scan counted 613 `SECURITY DEFINER` tokens before comment removal; the dedicated SQL-aware source checker parsed 609 function declarations after stripping comments. These are source metrics, not a live PostgreSQL catalog attestation.

## Validation performed

The following targeted suites passed after the fixes:

- RLS source coverage and `SECURITY DEFINER` ACL source checks.
- Security headers and API CSRF/origin boundary checks.
- Payment-intent, media upload, transfer request, messaging JSON, and privileged-review hardening checks.
- Local and durable rate-limit bounds and fail-closed behaviour.
- Wallet/transfer integrity and transfer-RPC timeout mapping.
- Migration filename/inventory synchronization, clean migration structure, and database contract source checks.
- Public-route boundary and mutation-domain ownership checks.
- Notification RPC privilege checks and Pi backend SDK lock verification.
- Wallet PIN/recovery hardening and Testnet payout defaults.
- Payment recovery, reconciliation, marketplace revenue reconciliation, and release hygiene.
- RUN664 push-worker body/secret checks: 7/7.
- RUN665 report-intake checks: 6/6.
- API upstream timeout coverage: 87/87.
- Syntax-only parsing of all 28 changed TypeScript/Edge Function files using the available Node runtime.

The full `verify:static` chain reached its final TypeScript-AST check after the earlier static suites and new RUN664/RUN665 checks passed, but it could not complete because the partial `node_modules` tree does not contain the `typescript` package. The full prebuild gate refused to run because the available Node runtime is `v22.16.0`; the project requires Node `24.15.0` (`.nvmrc` and package engine). A full Next.js build, ESLint run, TypeScript typecheck, Playwright execution, and npm audit were therefore not certified in this environment.

## Database and deployment work still required

Static migration source checks cannot establish the deployed database state. A read-only Supabase project listing returned one project named `greenhavenreg-cmd's Project` (`jhlsjnmfpakvibuuoygx`), but its identity was not explicitly marked Testnet. No live database query, advisor run, migration reconciliation, or database mutation was performed against an unconfirmed target.

Before claiming backend production readiness, the confirmed Testnet project still needs:

1. Live `get_issues` security/performance/health review and database advisor remediation.
2. Read-only catalog verification of RLS enabled/forced state, policies, grants, views, function ownership, `SECURITY DEFINER` search paths, overload-level execute ACLs, triggers, and storage policies.
3. Reconciliation of the 274 local migration sources with that project's actual migration history and database objects. The local inventory classifies 125 as `REQUIRED`, 1 as `REQUIRES_APPROVAL`, 2 as `PROPOSAL`, and 146 as `REVIEW_REQUIRED`; filename order is not evidence of application.
4. Disposable PostgreSQL 17 migration/concurrency rehearsal, followed by an explicitly approved Testnet migration plan.
5. Node 24.15.0 dependency installation, complete `npm run prebuild`, `npm run typecheck`, `npm run lint`, full Next.js build, and end-to-end Testnet acceptance.
6. A fresh registry-backed dependency vulnerability audit and controlled remediation plan.

**Release decision:** source hardening batch completed; live database acceptance and full build/runtime verification remain pending. Do not deploy this archive or promote any migration on the basis of this source-only report.
