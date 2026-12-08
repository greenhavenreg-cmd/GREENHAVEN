# RUN655 validation report — 2026-12-07

## Source candidate

- Candidate: `gh-connect@0.338.267` / RUN655, parent RUN654 (`0.338.266`).
- Accepted baseline remains RUN547 (`0.338.200`).
- Migration: `20261207210000_run655_atomic_social_domain_outbox_producers.sql`, marked REVIEW_REQUIRED and unapplied.
- Package, lockfile and app release metadata are aligned at `0.338.267`.

## Checks actually run

| Suite | Result |
|---|---:|
| RUN647 economic operations | 22/22 |
| RUN648 marketplace relationships | 39/39 |
| RUN649 marketplace reviews | 38/38 |
| RUN650 marketplace negotiation/protection | 67/67 |
| RUN651 cross-service integration | 20/20 |
| RUN651 workflow runtime | 52/52 |
| RUN652 marketplace notification bridges | 17/17 |
| RUN653 service event recovery | 16/16 |
| RUN654 outbox dispatch | 30/30 |
| RUN655 atomic producer / test-harness static checks | 48/48 |
| RUN644 Community governance regression | 30/30 |
| RUN616 Community Chat membership regression | 12/12 |
| RUN429 durable Community invitation regression | 17/17 |

**Total targeted checks: 408 passed.** These are source/static and runtime-unit checks; they are not PostgreSQL concurrency results.

Additional syntax checks: TypeScript transpile diagnostics were 0 for the modified social outbox consumer, both worker routes and release metadata; `bash -n` passed for the concurrency runner; `node --check` passed for the RUN655 checker.

## Database verification and unrun tests

A read-only query against the connected Supabase Testnet project confirmed PostgreSQL 17.12 and the required domain tables exist (`gh_community_invitations`, `gh_community_members`, `gh_messages`, `gh_conversation_members`, `gh_conversations`, `ghc_transactions`, `ghc_membership_entitlements`, `ghc_payment_intents`). It also confirmed `public.gh_domain_outbox` and `public.gh_outbox_enqueue(...)` are absent. RUN598 is therefore not installed on that project, so RUN655 cannot be exercised there without first applying the prerequisite. No database write was made.

Not run: applying RUN598/RUN655 to a disposable PostgreSQL instance; the SQL fixture for all 13 trigger events and rollback; 64-way concurrent enqueue and social-notification idempotency; 8-client `SKIP LOCKED` claims; real transaction rollback under concurrent sessions; retry timing; lease expiry recovery; dead-letter replay; or worker acknowledgement. The source environment has no local PostgreSQL server, `psql` or `pgbench`. The provided harnesses are ready for a disposable database but are not reported as passed.

Also not run: dependency-backed Node 24.15.x typecheck, ESLint, Next.js production build, browser/device/Pi Browser E2E, GitHub push or Vercel deployment.

## Safety boundary

- No Supabase migration applied.
- No GitHub push or Vercel deployment.
- No wallet, GHC, Pi payment, reward or membership data changed.
- RUN547 remains the accepted baseline; RUN655 is source-only and not production-certified.

Before Testnet application, apply/rehearse RUN598 and RUN655 in a disposable database, run both SQL acceptance assets, inspect notification dedupe across legacy inbox channels, review Supabase security advisors and reconcile migration history. Explicit authorization is still required before changing Testnet.

## Additional syntax checks

- TypeScript `transpileModule` syntax diagnostics: 0 for the modified social outbox consumer, shared worker route, social worker route and release metadata. This is syntax transpilation, not a full project typecheck.
- `bash -n scripts/test-run655-outbox-concurrency.sh`: passed.
