RUN569 repairs the Next.js TypeScript boundary: the Supabase notification sender is a Deno Edge Function whose existing `deno.json` pins `web-push@4.0.0`; the root Next.js TypeScript project now excludes only that Deno worker directory. No TypeScript strictness is weakened and worker runtime behavior is unchanged.

See `docs/RUN569-DENO-EDGE-TYPESCRIPT-BOUNDARY-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.222.md`. RUN547 remains the accepted baseline; production remains NOT APPROVED.

# GreenHaven GH-CONNECT — RUN569 Deno / Next.js TypeScript Boundary Repair

**Package:** `gh-connect@0.338.222`  
**Current source version:** `0.338.222`  
**Review candidate:** RUN569, derived from RUN568 (`0.338.221`)

See `docs/RUN568-WEBCRYPTO-BUILD-REPAIR-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.221.md`. RUN547 remains the accepted baseline; production remains NOT APPROVED.

# GreenHaven GH-CONNECT — RUN568 Web Crypto Build Repair

**Package:** `gh-connect@0.338.221`  
**Current source version:** `0.338.221`  
**Review candidate:** RUN568, derived from RUN567 (`0.338.220`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
Production status: **NOT APPROVED**


RUN567 tightens the Web Push worker's failure classification and request bounds, then records a read-only audit of the connected Supabase project. The connected project currently has no deployed notification worker, no push schema, no RUN566 social pagination migration and no installed `pg_cron`/`pg_net`; its environment is not identified as Testnet or Mainnet. No remote mutation, secret configuration or deployment was performed.

- RUN567 activation-readiness controls: 15/15; push-delivery-policy runtime invariants: 32/32; full `npm run verify:static` passed.
- RUN566 delivery/history regression: 114/114; push envelope/VAPID: 14/14; history cursor: 6/6.
- Prebuild dry-run discovered 538 checks (dry-run only); Deno lock generation/typecheck, Node 24.15.0 full build/typecheck/lint and live two-device acceptance remain outstanding.

See `docs/RUN567-NOTIFICATION-ACTIVATION-READINESS-2026-12-03.md` and `docs/UPGRADE-WORKLOG-0.338.220.md`. RUN547 remains the accepted baseline. Production status: **NOT APPROVED**.

RUN566 completes cross-source Load older pagination, adds deterministic social timestamp+ID cursors, preserves older pages across refresh, and invalidates history on account switches. It introduces a disabled-by-default Web Push sender Edge Function that claims and completes durable outbox work, decrypts stored subscription secrets, validates VAPID and provider endpoints, retries transient failures and records outcomes. Settings now provides explicit per-device push opt-in/out and category synchronization. Account-switch endpoint release, a durable worker heartbeat and aggregate outbox metrics are included; the app reports delivery ready only after a recent scheduler heartbeat. Remote delivery still requires migration/proposal reconciliation, secrets, worker deployment and scheduler activation; live two-device acceptance remains outstanding.

- RUN566 source contract: 112/112. Push envelope/VAPID runtime invariants: 14/14; history cursor runtime invariants: 6/6.
- `npm run verify:static` passed; prebuild dry-run discovered 536 checks.
- TypeScript syntax/transpilation diagnostics: zero across 18 changed files; full Node 24.15.0 semantic typecheck, lint, production build and live browser/device acceptance remain outstanding.
- Remote push delivery is not claimed as operational by the existence of configuration/subscription endpoints.
- RUN547 remains accepted; RUN566 is a review candidate. Production is NOT APPROVED.

See `docs/RUN566-NOTIFICATION-DELIVERY-AND-HISTORY-2026-12-02.md`, `docs/RUN565-NOTIFICATION-SECOND-PASS-HARDENING-2026-12-02.md`, `docs/UPGRADE-WORKLOG-0.338.219.md`, `docs/PROJECT_TRUTH.md` and `docs/SOURCE_OF_TRUTH.md`.
