# RUN628 — Phase B OpenMind AI usage-ledger foundation

## Implemented in source
- Added `openmind_ai_assistant` as a distinct Premium entitlement. Existing membership tiers are untouched.
- Extended the existing Phase B Premium subscription migration so only verified, active/trialing service-573 subscriptions receive the additive entitlement.
- Added a server-only usage-ledger adapter with reserve, settle and release operations. It checks Premium entitlement before reserving and fails closed when the database RPC is unavailable.
- Added an authenticated, durably rate-limited, private usage-summary endpoint. It explicitly reports that generation is disabled.
- Added a proposal SQL definition for an owner-scoped, idempotent ledger with serialized monthly reservations, 100 requests / 100,000 token monthly caps, bounded per-request reservation, actual-usage settlement, release, RLS and service_role-only RPCs.

## Not enabled
No OpenMind provider integration, API key, model selection, generation endpoint, streaming UI, or provider-cost billing has been introduced. The SQL is in `supabase/proposals/`, not canonical migrations, because the Supabase CLI is unavailable in this environment and the repository's migration process requires CLI-generated migration files. The summary endpoint will remain unavailable until a reviewed ledger migration is installed.

## Validation
Run `node scripts/check-phaseB-openmind-usage-ledger.mjs`. Full typecheck/build and PostgreSQL 17 execution/concurrency tests remain outstanding. No Supabase migration was applied; no GitHub push or Vercel deployment was performed.
