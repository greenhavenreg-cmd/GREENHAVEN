# RUN618 — Operator Mutation Rate-Limit Hardening

Date: 2026-12-04  
Baseline: RUN617 (`0.338.236`)  
Status: Source hardening candidate; not production-approved.

## Why this change was made

The existing route inventory identified several mutating operator endpoints without an explicit rate-limit call. Authentication and shared-key authorization remained present, but privileged mutation paths should also be protected against accidental retry storms and abuse after credential compromise.

## Changes

- Added `lib/server/security/operator-rate-limit.ts`.
- The helper uses the existing durable `gh_security_rate_limit_consume` control-plane path, with `onUnavailable: "deny"`.
- Buckets are static, route-scoped identifiers. Caller-provided actor labels, operator keys, request headers and secrets are not used as limiter keys.
- Rate-limit responses distinguish quota exhaustion (429) from unavailable durable limiting (503), and include `Retry-After`.
- Added limits after successful authorization and before request parsing/mutation for:
  - operational disputes: 20/minute
  - operational refunds: 20/minute
  - operational payout corrections: 12/minute
  - treasury case mutations: 20/minute
  - Pi A2U orchestration mutations: 20/minute
  - Pi A2U qualification mutations: 12/minute
- Added authenticated-user-scoped, fail-closed throttling for withdrawal operator status transitions: 12/minute.
- Restored the Community bottom-navigation unread badge using the existing shared `groupsAttentionCount` policy. It counts only Community conversations (not private group DMs), excludes archived and currently muted chats, respects expired timed mutes, announces the count accessibly, and refreshes the Community section when the active Community tab is tapped again.
- Updated RUN498/RUN501 regression contracts to assert the intended Community and Messages badge behavior.
- Repaired stale static assertions that still described removed/relocated UI: the Community directory’s old internal “bounded directory fallback” wording, the old bottom-navigation Cart location, and the old Community tab/chat membership assumptions. Assertions now verify the current user-facing copy, header Cart destination, and Members-policy auto-sync versus Approval-policy consent.
- Regenerated migration review documents from the canonical SQL directory: 263 migrations are now inventoried, and the RUN616 migration is explicitly classified `REVIEW_REQUIRED` and unapplied. This updates documentation only; it does not apply or mutate a database.
- Added `scripts/check-run618-operator-mutation-throttles.mjs` and registered it in `prebuild:checks` and `verify:static`.

## Safety preserved

- Existing operator-key checks and authenticated operator allowlists remain mandatory.
- No client-supplied actor identity is trusted or introduced.
- No ledger, wallet, payout, refund, dispute, settlement, or GHC issuance semantics were changed.
- Existing idempotency, provider verification, atomic RPC and no-store behavior remain in place.
- GHC remains separate from Pi; votes do not mint GHC.

## Verification

- RUN618 operator mutation throttle contract: 18/18.
- RUN582 financial API boundary audit: 34/34.
- RUN600 operator audit identity: 10/10.
- RUN601 creator funding actor: 10/10.
- RUN576 deployment preflight: 21/21.
- Project-truth contract: 11/11; migration inventory synchronized at 263/263.
- Documentation hygiene: passed after classifying and indexing the 4 December RUN605–RUN618 engineering notes.
- Full `npm run verify:static` was attempted several times. It exposed stale assertions, which were repaired; the final run exceeded the 300-second execution limit after progressing through the RUN562 onboarding checks. Therefore the full static suite is **not recorded as passed**.
- RUN617 visual system: 12/12.
- RUN498 nav attention and interest chips: 9/9; unread attention runtime tests: 11/11.
- RUN501 Messages/Community count badge and toast-dismiss checks: 7/7.
- RUN616 Community Chat membership automation: 12/12.
- Security headers: 7/7.
- Dependency security policy: 11/11.
- Secret-pattern scan: 3,302 text files scanned; zero potential secret values.

## Limitations and operator gates

- Full repository `verify:static`, TypeScript compilation, ESLint and Next.js production build have not yet been run in the required Node 24.15.0 environment.
- This source change does not apply or verify any database migration.
- Live database RLS, grants and service-role isolation require independent target-database verification. The source RLS inventory includes 40 explicitly allowlisted tables for operator/service-role review.
- No Testnet receipt, migration application, GitHub push, Vercel deployment or live runtime certification is claimed.
- Production remains NOT APPROVED until the operator Testnet receipt, migration apply/verification and supported Node 24 runtime build are complete.
