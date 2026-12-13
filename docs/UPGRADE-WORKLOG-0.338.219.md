# Upgrade worklog — 0.338.219 RUN566

**Date:** 2026-12-02  
**Parent:** RUN565 (`0.338.218`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Candidate status:** review only; production NOT APPROVED

## Scope

Finish the previously outstanding notification history, remote Web Push sender/outbox, delivery observability and multi-device acceptance foundations.

## Implementation

- Added deterministic social keyset pagination RPC and migration source.
- Added cursor/hasMore support for social, economy and announcement APIs; wired Load older into the notification bell.
- Preserved loaded older rows during foreground refresh and invalidated requests/cursors on account changes.
- Added Supabase Edge Function sender using pinned `web-push@4.0.0` Deno npm import, VAPID keypair verification, AES-GCM decryption, provider allowlisting, bounded batches/timeouts, retry/gone/failure handling and durable outbox completion.
- Added app-side live worker health probe and explicit `WEB_PUSH_SENDER_ENABLED` kill switch.
- Wired explicit remote-push opt-in/out and per-device category preferences into Settings.
- Added account-switch endpoint release RPC and foreground reconciliation; pending jobs for released endpoints are expired. Stale device rows are revoked when the browser subscription is absent. Logout now revokes the current device before session teardown and blocks logout if an existing local subscription cannot be revoked; account-switch reconciliation retries on reconnect/focus.
- Added aggregate outbox health RPC and CRON_SECRET-protected status endpoint.
- Added Vercel-to-Supabase worker proxy route. No schedule is declared/enabled in this candidate; production scheduler setup remains an operator step.
- Corrected remote-push proposal's AES-GCM auth envelope minimum length.
- Added two-device/account-isolation operator acceptance script.

## Verification status

- `npm run check:run566-notification-delivery-history`: passed, 112/112 source controls.
- `npm run test:run566-push-envelope`: passed, 14/14 runtime invariants covering server/Edge AES-GCM envelope compatibility, the former short-auth-envelope boundary, tamper/version rejection, matching/mismatched VAPID keypairs and application/worker encryption-key fingerprint parity.
- `npm run test:run566-history-cursor`: passed, 6/6 runtime invariants including preservation of sub-millisecond PostgreSQL timestamps and stable ID tie-breakers.
- `npm run verify:static`: passed, including RUN565 90/90 regression controls, RUN566 112/112 source controls and the 14/14 push-envelope/VAPID runtime test and 6/6 history-cursor runtime test.
- `npm run prebuild -- --dry-run`: 536 checks discovered; dry-run only, not a real prebuild.
- Dependency-lock integrity: passed. Documentation hygiene: passed. Project truth: 11/11. Migration inventory: 255 canonical files synchronized (125 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 127 REVIEW_REQUIRED).
- TypeScript syntax/transpilation diagnostics: zero across 18 changed TS/TSX/Edge Function files using the installed TypeScript compiler. This is syntax/transpilation only, not full semantic typechecking.
- Node runtime: 22.16.0 (project requires 24.15.0).
- `node_modules`: absent.
- Deno: unavailable; Edge Function execution and `deno check` not locally verified, and no `deno.lock` was generated. Generate/commit the resolved Deno lockfile and run `deno check` before deployment. Supabase's current guidance supports pinned npm dependencies and Node built-ins in Edge Functions, recommends per-function `deno.json`, and documents pg_cron + pg_net + Vault scheduling; the exact `web-push` runtime bundle still requires deployment verification.
- Live two-device acceptance: not run; requires deployed app, two same-account sessions, a separate-account session and dedicated test notification.
- Remote push delivery: not activated; requires reconciled database proposal, applied migration, deployed Edge Function, VAPID/encryption/worker secrets, scheduler configuration and physical browser/device acceptance.

## Explicit non-actions

No Supabase migration was applied. No Vercel schedule was enabled or deployment made. No secrets were created or changed. No Git push was made. No Mainnet or financial authority was changed.

RUN547 remains accepted; RUN566 is a review candidate. Production remains NOT APPROVED.

## Coordinated implementation sequence

1. Reopen and verify the RUN565 source archive as the parent candidate.
2. Trace the notification bell through all four durable notification sources and identify page-boundary behavior.
3. Add deterministic timestamp-plus-ID pagination for the legacy social source.
4. Extend economy and announcement APIs with bounded lookahead and keyset cursors.
5. Add the bell's cross-source Load older interaction and preserve loaded pages through refresh/account changes.
6. Audit subscription registration, local device preferences and account-switch ownership boundaries.
7. Implement the opt-in/out Settings flow and explicit account-switch endpoint release.
8. Implement the Edge Function sender and durable outbox claim/completion outcomes.
9. Add aggregate delivery metrics, internal worker/status routes and the live acceptance harness.
10. Run focused source checks, full static verification, TypeScript syntax transpilation and archive integrity checks; record runtime and deployment limitations.

Verification is limited to the **source-only verification scope** described above. A supported Node.js **24.15.0** semantic typecheck, lint and production build are still required.

Required build runtime: Node.js 24.15.0.
