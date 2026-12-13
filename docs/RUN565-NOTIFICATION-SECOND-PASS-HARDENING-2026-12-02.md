# RUN565 — Notification system second-pass hardening

**Package:** `gh-connect@0.338.218`  
**Parent candidate:** RUN564 (`0.338.217`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** review candidate only — **NOT APPROVED** for production.

## Audit scope

Second-pass audit across the notification bell, all four notification read sources, server list/read routes, legacy/canonical store overlap, mark-all semantics, cursor handling, push subscription lifecycle, delivery capability reporting, service-worker fetch/cache rules and notification-click handling. Also reviewed the existing remote-push architecture and SQL proposal without applying it.

## Confirmed weaknesses and surgical fixes

1. **Economy mark-all only covered loaded rows.** The bell previously derived legacy economy IDs from its currently loaded notification array and sent one read request per visible item. This missed older unread economy notifications. It now calls the existing authenticated `/api/economy/notifications/read-all` operation, which marks all unread rows in the server store. The four-store all-success gate and single-flight guard remain.
2. **Read API throttling was inconsistent.** Unified, social, economy and system-announcement GET routes now apply user-scoped read throttles. Existing mutation throttles remain in place. Responses for private notification data now consistently use private/no-store headers where changed.
3. **Cursor and payload validation was uneven.** Unified and economy list endpoints now require a paired timestamp/ID cursor and validate both values. Social timestamp cursors reject malformed, unsafe, non-positive and implausibly future values. Social and announcement mutation handlers reject non-object JSON, malformed ID lists and invalid mark-all types rather than coercing arbitrary values.
4. **Economy history lacked keyset cursor support.** The checked economy store now accepts a bounded timestamp+ID cursor, uses deterministic `created_at.desc,id.desc` ordering and applies a PostgREST keyset predicate. Existing callers without a cursor remain compatible.
5. **Announcement mark-all silently stopped at 50.** It now pages active announcements in batches of 500, processes read upserts in bounded batches, and fails closed at a documented 10,000-row ceiling rather than claiming success after an incomplete first page.
6. **Push registration could destroy a working local subscription on a failed save.** The client now checks for an existing browser subscription and only unsubscribes after a failed server upsert if this attempt created a new subscription.
7. **Delivery capability reporting contradicted the implementation.** Subscription-management routes exist, so the capability is now reported as present; provider sender remains absent and remote Web Push remains explicitly not configured/disabled.
8. **Unread badge undercounted after the visible page cap.** The bell now uses the canonical unified unread-count endpoint for the exact social/economy projection count, then adds independent announcement and local-only counts. It falls back to the loaded-row calculation if the exact count request is unavailable.
9. **Service-worker cleanup and click robustness.** Legacy GreenHaven static cache generations are now included in cleanup, and a malformed window-client URL no longer aborts the entire notification-click focus loop. API and authenticated navigation cache protections remain unchanged.

## Research-informed design decisions

- Web Push subscriptions are treated as expiring/revocable delivery endpoints, not proof of delivery. The sender remains disabled; subscription lifecycle and sender work must be deployed and verified separately.
- Private notification content remains generic in the service-worker push display; authenticated detail is fetched only after app open.
- User-scoped authorization is retained at each API boundary; IDs/cursors are selectors, never authorization proof.
- Read/list workloads are explicitly bounded and throttled to reduce unbounded resource consumption.

## Verification

- `scripts/check-run565-notification-hardening.mjs`: **90/90 source controls**.
- `npm run verify:static`: **passed, 63/63 top-level verification groups**.
- Existing RUN564 notification contract: **130/130**; RUN504 outage-presence durability: **15/15**; Phase 11.2.2 delivery-capability runtime: **14/14**; Phase 11.2.4 remote-push architecture: **22/22**.
- Dependency-lock integrity, documentation hygiene and project-truth checks: **passed** (project truth 11/11).
- TypeScript transpilation diagnostics: **zero** for eight changed TS/TSX modules/routes. Service worker and checker JavaScript syntax checks passed.
- `npm run prebuild -- --dry-run`: **533 checks discovered**, dry-run only.
- Node runtime is 22.16.0 while project requires 24.15.0; dependencies are not installed. Full semantic TypeScript, ESLint, Next production build and browser/device testing are not claimed.

## Explicit non-claims

No SQL migration was added or applied. No Supabase mutation, VAPID secret change, provider sender activation, Git push or Vercel deployment was performed. Remote Web Push remains disabled. Cross-device push delivery/read synchronization is not verified. RUN547 remains the accepted source of truth; RUN565 is a review candidate only. Production remains **NOT APPROVED**.
