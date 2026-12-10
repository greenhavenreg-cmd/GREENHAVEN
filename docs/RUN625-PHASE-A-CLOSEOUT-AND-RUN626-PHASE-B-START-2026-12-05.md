# RUN626 — Phase A source closeout and Phase B Creator/Research start

Release: `0.338.238`  
Parent: RUN625 Phase A package (`0.338.237`).

## Phase A closeout

- Marketplace Pro seller catalogue export remains server-entitlement gated and scoped to the authenticated seller's currently loaded listings.
- Curation Studio supports private collections and saved post references with owner checks, durable rate limits and service-role-only database access.
- Unified entitlements continue to union Premium capabilities with the existing Free/VIP/VVIP membership entitlement set. Premium expiry does not modify membership.
- Curation organisation does not buy vote weight, rewards, organic reach, ranking, moderation or editorial influence.
- Phase A source checks: 29/29.

The Phase A database migration remains `REVIEW_REQUIRED`. It has not been applied to Supabase. Phase A is source-complete, not remotely activated. Testnet history reconciliation and disposable PostgreSQL replay remain mandatory before a separately approved application.

## Phase B delivered in source

### Creator Pro
- Server-only Premium entitlement gate for creator analytics.
- Authenticated owner-scoped post reads; bounded to 100 posts.
- Current and previous 30-day post cohorts, views, engagements, engagement rate and top-five post summary.
- Explicitly describes metrics as lifetime counters grouped by post creation date, not time-windowed view events.
- No viewer identity, private message or wallet credential exposure.
- Creator Tools shows active, locked and unavailable states without estimating missing data.

### Intelligence / Research Pro
- Server-only Premium report-export gate, in addition to existing project role authorization.
- Weekly response volume and review-status aggregate CSV.
- Bounded to 20,000 response rows; reports bounded coverage in response headers.
- Suppresses weekly cohorts below five responses and status categories below five.
- Excludes response answers and free-text content from the export.
- Research Studio shows the export action only after a successful Premium access check.

Creator content export, brand workspace, advanced cross-tab analysis and collaboration workspaces remain planned; no unused entitlement is granted for those unfinished features.

## New additive migration

`20261205120000_phaseB_creator_research_premium_entitlements.sql` updates the default Premium capability set and widens only verified, active/trialing service-573 rows with an unexpired period. Existing entitlement keys are preserved. It does not modify membership tables or balances.

Both Phase A and Phase B migrations are classified `REVIEW_REQUIRED`; neither has been applied remotely.

## Verification and limitations

- Phase A static entitlement checks: 29/29.
- Phase B Creator/Research checks: 19/19 (see `scripts/check-phaseB-creator-research-premium.mjs`).
- Migration inventory regenerated: 265 canonical SQL files.
- No remote Supabase migration, payment, GitHub push or Vercel deployment was performed.
- Full dependency-backed typecheck, lint, prebuild and Next.js build remain outstanding. The available runtime is Node 22.16; project requires Node 24.15 and dependencies are not installed in this environment.
- Pi subscription checkout, renewals, cancellation, refund and durable processing remain disabled/not implemented. The new features cannot be acquired through client-side claims; the Premium ledger still requires trusted provider verification.

Production remains NOT APPROVED.
