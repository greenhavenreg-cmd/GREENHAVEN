# RUN629 — Phase B Creator Publishing foundation

## Scope delivered in source
- Added an authenticated `/api/social/creator/scheduled-posts` API for listing, creating and cancelling scheduled posts.
- Schedule creation is owner-bound to the verified server session; author identity and display fields are loaded server-side, never accepted from the browser.
- Added bounds: 5 minutes to 90 days in the future, 5,000 content characters, 10 HTTPS images, bounded HTTPS video URL, and no community or private media references in this first publishing slice.
- Added stable owner-scoped idempotency IDs so retrying the same schedule request returns the same scheduled post rather than creating duplicates.
- Added durable rate limits that fail closed when the shared limiter is unavailable.
- Added a cron-secret-protected dispatch endpoint. It claims a bounded lease batch, validates the payload identity, calls the canonical idempotent `gh_post_create` RPC, acknowledges successful posts and schedules bounded retries for failures.
- Added a Creator Studio Publishing Workspace with a schedule form, audience selection, status history, cancellation for pending jobs and explicit unavailable-state messaging.
- Expanded the existing professional/business identity into a Brand Workspace: tagline, website, logo, cover image, validated brand colour, primary call-to-action label and HTTPS destination. It reuses the same GreenHaven account/profile record and does not create duplicate business identities.
- Added a database proposal with RLS, no client table access, service-role-only RPCs, owner/idempotency constraints, due-job indexes, SKIP LOCKED claims, leases, retry backoff and terminal failure state.
- Added Research Pro advanced cross-tab CSV reports for up to four single-choice/dropdown questions. Cross-tab cells below five respondents are suppressed; free-text answers and respondent identifiers are never selected or exported.
- Added a collaborative Research Workspace with shared notes, recent activity, and audit events for collaborator invitations, acceptance, role changes, suspension, reactivation and revocation. Notes are owner/editor-only; reviewers have read-only access. It reuses the existing research audit table and existing project capability resolver.

## Deliberately gated
- SQL is stored in `docs/database-proposals/RUN629_CREATOR_SCHEDULED_PUBLISHING.sql`; it is not in canonical migrations and has not been applied.
- Scheduler API returns unavailable until the proposal is reviewed and installed in Testnet.
- Worker dispatch requires `GHC_CREATOR_PUBLISH_CRON_SECRET` (minimum 32 characters) and an external scheduler/cron invocation. No Vercel cron schedule was added because deployment-plan frequency/eligibility has not been confirmed.
- First release schedules personal-feed text posts and public HTTPS media only. Community posts, private GreenHaven media IDs, quote posts, attachments/PDFs and cross-posting are intentionally excluded until the worker can revalidate those permissions and attach media atomically.
- No automatic publishing occurs merely because the UI exists. The dispatcher is inert until the database functions and cron secret are configured.

## Verification
- `node scripts/check-run629-creator-scheduled-publishing.mjs`
- `node scripts/check-run629-research-collaboration-and-advanced-report.mjs`
- `node scripts/check-run629-creator-brand-workspace.mjs`
- `node scripts/check-phaseB-openmind-usage-ledger.mjs`
- `node scripts/check-phaseB-creator-export.mjs`
- `node scripts/check-phaseB-creator-research-premium.mjs`
- `node scripts/check-phaseA-premium-entitlements.mjs`
- `node scripts/check-release-hygiene.mjs`
- `node scripts/generate-migration-inventory.mjs --check`

Full project typecheck, ESLint, Next.js production build, PostgreSQL migration execution and multi-worker concurrency tests remain outstanding. The advanced report and collaboration endpoints are source-integrated but have not yet been exercised against live Testnet response/member data. No Supabase migration was applied; no GitHub push or Vercel deployment was performed.
