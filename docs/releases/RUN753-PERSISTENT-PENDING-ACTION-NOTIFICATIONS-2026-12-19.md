# RUN753 — Persistent Pending-Action Notifications (2026-12-19)

## Objective
Make the notification bell a dependable action centre for pending relationship and matching activity in both Mainnet and Testnet, while retaining existing privacy, blocking, authentication and request rules.

## Implemented
- Notification refresh now reads the authenticated incoming connection-request inbox and the authenticated matching inbox.
- Incoming connection requests are projected as stable request-scoped pending notifications with a direct destination to the incoming connection-request area.
- Incoming matching interests are projected as stable actor-scoped pending notifications with a direct destination to the matching inbox/profile context.
- Pending items remain unread while the underlying action is pending, even after the user opens the notification. They disappear naturally when the server-side request/interest no longer appears in the pending source.
- Pending action rows are not permanently suppressed by device-local dismiss markers.
- Existing durable notifications are checked to avoid duplicating the same request or matching interest.
- Pending actions are included in the unified attention summary.
- Existing server-side authentication, block filtering and match privacy checks remain authoritative. This change does not bypass relationship restrictions.

## Verification
- `scripts/check-run753-pending-action-notifications.mjs`: 12/12 passed.
- `scripts/check-run752-user-facing-error-contracts.mjs`: 11/11 passed.
- `scripts/check-run749-mainnet-withdrawals-disabled.mjs`: 16/16 passed.

## Scope and release status
The shared notification experience is used by both environment variants. This is a local source update only. No GitHub push, Vercel deployment, production promotion or Supabase migration was performed as part of RUN753. Full Node 24.15.0 typecheck/build and live Mainnet/Testnet two-account acceptance remain required before release.

Mainnet withdrawal and outgoing A2U controls remain disabled and fail-closed.
