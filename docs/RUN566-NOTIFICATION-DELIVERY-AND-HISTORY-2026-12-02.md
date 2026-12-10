# RUN566 — Notification history, remote delivery and device-isolation hardening

**Package:** `gh-connect@0.338.219`  
**Parent candidate:** RUN565 (`0.338.218`)  
**Accepted source baseline:** RUN547 (`0.338.200`)  
**Production:** **NOT APPROVED**

## Audit findings

RUN566 follows the notification path across the bell, unified/social/economy/announcement stores, authenticated APIs, device preferences, subscription storage, service worker, remote-push proposal and delivery operations.

Confirmed gaps addressed in this increment:

1. The bell had no user-facing way to traverse history beyond each source's initial bounded page.
2. The social source used a millisecond-only cursor, which could skip rows sharing the same timestamp.
3. The existing per-device `push` preferences did not actually register a remote Web Push subscription from Settings; subscription helpers existed but were not wired into the user's opt-in flow.
4. A browser push endpoint could remain attached to the previous account after an account switch until the user explicitly registered it again.
5. The repository contained a push outbox proposal and subscription APIs, but no sender worker to claim jobs, call a push service, or record delivery outcomes.
6. There was no aggregate operational view for outbox backlog, provider acceptance, expiration, or permanent failure.
7. The proposal's minimum ciphertext length for the encrypted `auth` key was too high for valid AES-GCM envelopes generated from the minimum accepted Web Push auth key.

## Implemented changes

### Cross-source history

- Added a visible **Load older notifications** action to the bell.
- Added per-source keyset cursors and `hasMore` tracking for unified, social, economy and system-announcement notifications.
- The unified inbox remains canonical when available; social/economy history pagination is used as the fallback when the unified source is unavailable, avoiding duplicate traversal of the same projected events.
- Social pagination now uses `(created_at, id)` as a deterministic cursor through additive RPC `gh_social_notifications_list_v2`.
- All database-backed cursors preserve the exact PostgreSQL timestamp string, including sub-millisecond precision; numeric milliseconds remain only a fallback for in-memory rows.
- Economy history uses the timestamp-plus-ID cursor with a lookahead row for accurate `hasMore`.
- Announcement history uses `(published_at, id)` with active/expiry filtering retained.
- Loaded older rows survive routine foreground refreshes. Account changes clear cursor and loaded-page state; in-flight responses are discarded if the authenticated identity changes.

### Remote Web Push sender and durable outbox consumer

- Added `supabase/functions/notification-push-worker`, using the pinned Deno npm import `web-push@4.0.0`.
- The worker authenticates with a dedicated high-entropy shared secret and calls the existing service-role-only outbox claim/completion RPCs.
- It decrypts versioned AES-256-GCM subscription envelopes, verifies the configured VAPID keypair, revalidates the push endpoint against an explicit provider host allowlist, and sends a minimal generic payload with a short TTL.
- Provider outcomes are separated into accepted, retry, gone/expired and permanent failure. 404/410 endpoints are expired; 429 and 5xx/network failures are retried; permanent client errors are recorded as failures. Bounded provider `Retry-After` hints are honoured.
- Batch size, concurrency (five in-flight deliveries), RPC/provider timeouts and retry delays are bounded. The worker does not log endpoints, user IDs, encryption material or notification payloads.
- “Accepted” means accepted by the push service. It does **not** prove the operating system displayed the notification or that the user saw it.
- The sender remains disabled by default through `WEB_PUSH_SENDER_ENABLED=false`.

### Application activation and Settings

- The app now checks the deployed Edge Function's authenticated health response before reporting remote delivery as enabled or allowing a new subscription registration. The health handshake verifies a recent durable scheduler heartbeat, matching VAPID public keys and the same non-secret fingerprint of the subscription-encryption key across the app and Edge Function.
- Settings now has explicit **Enable remote push on this device** and **Disable remote push on this device** controls.
- Per-device category choices are sent with subscription registration and synchronized when the user changes categories after enabling remote push.
- Failed synchronization restores the prior local preference state instead of claiming the server accepted a change.
- Service-worker subscription-change events notify foreground clients that the subscription may need to be re-enabled; the worker does not silently create a new subscription without foreground consent.
- Account-switch reconciliation releases the browser's current endpoint from its previous account, expires pending outbox work for that endpoint and unsubscribes locally. Stale server subscriptions are also revoked when the browser no longer has a matching local subscription. Logout revokes the current browser binding before session teardown and fails closed if an existing local subscription cannot be revoked. The new account must explicitly opt in to remote push.

### Delivery observability

- Added service-role-only `gh_notification_push_outbox_status()` and durable worker heartbeat state/RPC to the remote-push SQL proposal. The app does not claim delivery is enabled until the scheduler has invoked the worker within the last five minutes.
- Added a CRON_SECRET-protected internal status endpoint exposing aggregate counts only: active subscriptions, pending due, scheduled retry, processing leases, accepted/expired/failed in the last 24 hours, and last/oldest timestamps.
- No endpoint URLs, subscription keys, user identifiers or notification bodies are returned.
- Added a Vercel-to-Supabase worker proxy route with bounded timeout and constant-time secret comparison.

### Database and release boundaries

- Added additive migration source `20261202190000_run566_social_notification_keyset_pagination.sql`; it is not applied to any Supabase project.
- Updated the existing remote-push proposal to correct the encrypted auth-key constraint and add endpoint-release and aggregate-status RPCs. The proposal remains unapproved/unapplied pending migration reconciliation.
- No financial, wallet, Pi, GHC ledger or identity authority was changed.
- No remote scheduler was activated, no VAPID/encryption/worker secrets were configured, and no Supabase or Vercel deployment was performed.

## Operator activation prerequisites

1. Reconcile the new social pagination migration against Testnet and Mainnet histories before applying it.
2. Reconcile and approve the remote-push proposal as a separate database change. Confirm table constraints, RPC signatures, grants, RLS and trigger semantics against the live database before application.
3. Deploy `notification-push-worker` with `verify_jwt=false`; the function still enforces `Authorization: Bearer NOTIFICATION_PUSH_WORKER_SECRET` itself.
4. Set the same high-entropy `NOTIFICATION_PUSH_WORKER_SECRET` in the Supabase Edge Function and Vercel project. Set `WEB_PUSH_SENDER_ENABLED=true` only after the worker is deployed and verified.
5. Configure matching `WEB_PUSH_VAPID_PUBLIC_KEY`, `WEB_PUSH_VAPID_PRIVATE_KEY`, `WEB_PUSH_VAPID_SUBJECT`, and `WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY` in both required runtimes. The encryption key must be 32 bytes encoded as base64url; do not reuse it as a VAPID key.
6. Enable the Supabase Cron path by enabling the `pg_cron`, `pg_net` and Vault extensions, create the three named Vault secrets described in `supabase/proposals/20261202_notification_push_scheduler.sql`, then review and explicitly approve that scheduler proposal. Supabase documents this pg_cron + pg_net pattern for invoking Edge Functions and recommends Vault for the project URL and secret key. The schedule itself is intentionally not added or enabled in this source-only candidate. Start at one-minute intervals with the bounded 20-item Supabase Cron batch (the optional Vercel proxy is limited to five items per invocation), then tune from measured backlog and provider responses. The outbox lease is three minutes to cover the bounded worker window and prevent premature reclaims. See [Supabase scheduled Edge Functions guidance](https://supabase.com/docs/guides/functions/schedule-functions) and [Supabase Edge Function dependency guidance](https://supabase.com/docs/guides/functions/dependencies).
7. Alternatively, if the deployment uses Vercel scheduling, set Vercel `CRON_SECRET` and call `GET /api/internal/notifications/push-worker`; the Vercel proxy route is an optional alternate scheduler entrypoint, not a second worker.
8. Use `GET /api/internal/notifications/push-worker/status` with the CRON bearer secret to monitor backlog and outcomes; also inspect Supabase `cron.job_run_details` and Edge Function logs.
9. Confirm provider acceptance, expired endpoint cleanup, retry/backoff, worker overlap and service-worker display on actual devices.

## Live two-device acceptance

A reusable operator script is included at `scripts/operator-notification-two-device-acceptance.mjs`. It requires two session cookies for the same account, a third session for another account, and a dedicated test notification ID that is safe to mark read. It checks same-account visibility, cross-account isolation, read-state persistence on device A and read-state propagation to device B. It was not run in this source-only environment because no live sessions or deployment were supplied.

Remote push delivery acceptance additionally requires a real browser subscription on each device, an opt-in for each device, a generated test event, a scheduler invocation and confirmation that each target browser receives the generic push. The worker's provider-accepted metric must not be interpreted as device-display confirmation.

## Verification

- RUN566 source-contract checker: `npm run check:run566-notification-delivery-history` passed 112/112.
- Push envelope/VAPID compatibility test: `npm run test:run566-push-envelope` passed 14/14.
- History cursor runtime test: `npm run test:run566-history-cursor` passed 6/6, including exact sub-millisecond timestamp preservation.
- Full `npm run verify:static` passed, including the RUN565 90/90 regression suite.
- `npm run prebuild -- --dry-run` discovered 536 checks; dry-run only.
- TypeScript syntax/transpilation diagnostics were zero across 18 changed TS/TSX/Edge Function files; this is not a full semantic project typecheck.
- Dependency-lock integrity, documentation hygiene and project-truth checks passed; migration inventory synchronized at 255 canonical files.
- Node 22.16.0 is the available local runtime; the project requires Node 24.15.0. Dependencies are not installed. Full semantic TypeScript, ESLint, Next.js production build and supported-runtime prebuild are not claimed.
- Deno is unavailable in the local environment, so the Edge Function has not been executed locally and no `deno.lock` was generated. Generate/commit the resolved Deno lockfile and run `deno check` before deployment; live provider tests remain required.
- The migration and proposal were not applied; no Git push, Vercel deployment, secret change or remote provider mutation was performed.

## Source-of-truth decision

RUN566 is a review candidate derived from RUN565. RUN547 remains the accepted user-designated source-of-truth archive until the user explicitly approves a newer candidate. Production remains **NOT APPROVED** pending supported-runtime build, migration reconciliation, scheduler/secret setup and live multi-device acceptance.

**Migration status:** No migration was applied to any Supabase project. The new scheduler SQL is a separate proposal and was not executed.
