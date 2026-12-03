# GreenHaven GH-CONNECT — RUN566 Notification History & Delivery Hardening

**Package:** `gh-connect@0.338.219`  
**Current source version:** `0.338.219`  
**Review candidate:** RUN566, derived from RUN565 (`0.338.218`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
Production status: **NOT APPROVED**

RUN566 completes cross-source Load older pagination, adds deterministic social timestamp+ID cursors, preserves older pages across refresh, and invalidates history on account switches. It introduces a disabled-by-default Web Push sender Edge Function that claims and completes durable outbox work, decrypts stored subscription secrets, validates VAPID and provider endpoints, retries transient failures and records outcomes. Settings now provides explicit per-device push opt-in/out and category synchronization. Account-switch endpoint release, a durable worker heartbeat and aggregate outbox metrics are included; the app reports delivery ready only after a recent scheduler heartbeat. Remote delivery still requires migration/proposal reconciliation, secrets, worker deployment and scheduler activation; live two-device acceptance remains outstanding.

- RUN566 source contract: 112/112. Push envelope/VAPID runtime invariants: 14/14; history cursor runtime invariants: 6/6.
- `npm run verify:static` passed; prebuild dry-run discovered 536 checks.
- TypeScript syntax/transpilation diagnostics: zero across 18 changed files; full Node 24.15.0 semantic typecheck, lint, production build and live browser/device acceptance remain outstanding.
- Remote push delivery is not claimed as operational by the existence of configuration/subscription endpoints.
- RUN547 remains accepted; RUN566 is a review candidate. Production is NOT APPROVED.

See `docs/RUN566-NOTIFICATION-DELIVERY-AND-HISTORY-2026-12-02.md`, `docs/RUN565-NOTIFICATION-SECOND-PASS-HARDENING-2026-12-02.md`, `docs/UPGRADE-WORKLOG-0.338.219.md`, `docs/PROJECT_TRUTH.md` and `docs/SOURCE_OF_TRUTH.md`.
