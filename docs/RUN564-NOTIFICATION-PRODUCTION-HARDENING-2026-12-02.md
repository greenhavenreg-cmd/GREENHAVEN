# RUN564 — Notification centre production hardening

**Package:** `gh-connect@0.338.217`  
**Parent candidate:** RUN563 (`0.338.216`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** review candidate only — **NOT APPROVED** for production.

## Audit scope

Reviewed the notification bell/overlay, list and thread presentation, category buckets, unread and priority focus filters, empty and outage states, source aggregation, read/dismiss/mark-all actions, deep-link routing, preferences and push subscription surfaces, server list/read endpoints, account-switch handling, and notification producer refresh events.

## Findings and implementation

1. The bell fetched four durable sources (unified, social, economy and system announcements), but surfaced only a coarse durable boolean. A successful unified read could make a partial failure of another producer look like a fully synchronized inbox.
2. The category list and thread rendering retained distinct source adapters and existing account-isolation logic; those were preserved. Initial fetch now uses an announced loading skeleton, so a not-yet-loaded empty array is not presented as a confirmed empty inbox.
3. The list's “Up to date” label could be shown after a successful refresh even when the last refresh had only a subset of source stores available.
4. Local-only notification dismissals remain device-local; they do not falsely mutate durable server read state.
5. The notification action contract includes a retry action for failed read persistence; retry remains a read-state retry, not an arbitrary business action.

### RUN564 changes

- Added `lib/notification-source-health.ts`, a pure four-source health summarizer with healthy, partial and unavailable states.
- Notification refresh now records independent availability for unified, social, economy and announcements.
- A partial-source outage is visibly disclosed instead of being represented as a fully synchronized inbox.
- The list status now distinguishes Syncing, Offline (saved activity), Sync unavailable, Partial sync (source count), Synced and Checking.
- Last confirmed durable rows continue to be preserved by the existing outage-retention logic; account-switch reset and request-generation guards remain in place.
- Existing category routing, deep-link sanitization, read-state server writes, mark-all single-flight protection, push preference routes and subscription contracts remain intact.
- Added a 120-control production source contract and 15 runtime invariants for the source-health policy.

## Twelve areas reviewed (ten controls per area)

1. Bell and modal lifecycle — accessible name, expanded state, dialog semantics, portal, focus management and close behaviour.
2. Unread count and refresh — durable/local merge, event refresh, foreground recovery, request generations and account-switch invalidation.
3. Source-health truth — independent four-store status, partial outage, full outage and truthful sync labels.
4. Category buckets — All, Social, Messages, GHC, Rewards, Requests, Community, Marketplace and System.
5. Priority and threads — priority ranking, grouping, channel history, progressive rendering and attention cards.
6. Empty and outage states — announced initial loading skeleton, category-specific copy, no-unread/no-priority, offline and unavailable states, recovery navigation.
7. Read and dismiss — optimistic state, canonical server confirmation, rollback on failure and device-local dismissal semantics.
8. Mark-all — single-flight, multi-store writes, durable success confirmation, failure broadcast and reconciliation.
9. Deep links and actions — sanitized destinations, contextual labels, explicit actions and retry semantics.
10. Preferences and delivery — authenticated preference route, push config/subscription endpoints and delivery contracts.
11. Server authorization and bounds — authenticated list/read APIs, bounded JSON, rate limits and no client notification creation.
12. Account isolation and release integrity — request identity guards, abort on account switch, no-store responses, release docs and source policy.

## Verification

- `scripts/check-run564-notification-production.mjs`: **120/120** source controls.
- `scripts/test-run564-notification-source-health.mjs`: **15/15** runtime invariants.
- `npm run verify:static`: **passed** (includes the RUN564 source and runtime suites).
- `npm run prebuild -- --dry-run`: **532 checks discovered**; dry-run only, no prebuild execution.
- Dependency-lock integrity: passed. Documentation hygiene: passed. Project truth: 11/11.
- TypeScript transpilation diagnostics: zero for the modified notification bell TSX and source-health policy TS files.
- Full Node 24.15.0 dependency-backed typecheck, lint, Next.js production build and browser/device acceptance: not run here.

## Explicit non-claims and remaining acceptance

This increment does not claim that remote push delivery is operational merely because configuration/subscription endpoints exist. The existing remote-push proposal remains a proposal and must be reconciled with provider configuration, VAPID secrets, service-worker behaviour, subscription lifecycle and delivery observability. This increment does not add SQL migrations or alter notification storage schemas.

No Supabase mutation, migration application, Git push, Vercel deployment or secret change was performed. RUN547 remains the accepted user-designated source of truth. RUN564 is a review candidate only. Production remains **NOT APPROVED**.
