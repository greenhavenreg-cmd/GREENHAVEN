# RUN567 — Notification activation readiness and worker retry safety

**Package:** `gh-connect@0.338.220`  
**Parent candidate:** RUN566 (`0.338.219`)  
**Accepted source baseline:** RUN547 (`0.338.200`)  
**Status:** review candidate only; production **NOT APPROVED**

## Why this increment exists

RUN566 supplied the source foundations for social history pagination, remote Web Push, a durable outbox, an Edge Function worker, heartbeat-based readiness and a separate Vault-backed scheduler proposal. This increment makes the worker safer under provider and local-data failures, then checks the connected Supabase project read-only to determine whether activation can proceed safely.

## Surgical source fixes

1. **Worker batch ceiling:** reduced the Edge Function request cap from 50 to 20, matching the scheduler's proposed batch size. This keeps the maximum claim within the designed one-minute schedule cadence and avoids a direct caller requesting a batch whose sequential five-item groups could outlive the worker lease/runtime budget.
2. **Failure classification:** deterministic local faults (invalid/corrupt encrypted envelopes, unsupported versions, malformed subscription keys and unknown errors) are now permanently failed rather than retried eight times. HTTP 404/410 still expire endpoints; HTTP 408/425/429 and 5xx responses retry; only a finite allowlist of known network/timeout failures retries without an HTTP status.
3. **Credential parsing:** the worker now requires an explicit Bearer token and bounds the credential to 32–256 characters before constant-time comparison. Oversized/malformed authorization values are rejected before comparison.
4. **Regression coverage:** added a pure delivery-policy module and runtime tests covering permanent, expired and transient outcomes.

No notification database schema, financial authority, user identity authority or release gate was changed. No migration was added.

## Connected Supabase project — read-only activation audit (2026-12-03)

The connected workspace exposes exactly one Supabase project:

- Project ref: `jhlsjnmfpakvibuuoygx`
- Display name: `greenhavenreg-cmd's Project`
- Region: `eu-west-1`
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: `17.12.0.000` (PostgreSQL 17)

The project is **not labelled Testnet or Mainnet** by the available project metadata. It must not be assigned to either environment by inference.

Read-only checks returned:

| Check | Live result | Activation meaning |
|---|---|---|
| Migration history | 247 entries; latest version `20261126161651` | The connected DB history is behind this source archive. |
| RUN566 social pagination migration `20261202190000` | Not present | Do not use the new RPC until history/schema reconciliation and approval. |
| Remote-push tables | `gh_notification_push_subscriptions`, `gh_notification_push_outbox` and `gh_notification_push_attempts` are absent from the returned public table inventory | The push proposal is not applied on this project. |
| Deployed Edge Functions | None returned | The `notification-push-worker` is not deployed here. |
| `pg_cron` | Available extension, no installed version reported | Scheduler extension is not enabled. |
| `pg_net` | Available extension, no installed version reported | HTTP invocation extension is not enabled. |
| Vault | Installed version `0.3.2` | Vault is present, but required secrets were not inspected or created. |
| Security/performance/health issues | No warning-or-higher issues returned; all three advisor groups reported complete | This is not a substitute for notification-specific runtime acceptance. |

The project exposes a `main` branch, but the available metadata does not identify its network/environment. The live migration history ends before multiple later source migrations; therefore a migration-count comparison alone cannot establish that this project is the correct Testnet or Mainnet target. Reconcile the complete source manifest and SQL hashes against the intended environment before any DDL.

## Activation blockers and explicit boundaries

- **Social pagination migration:** source-only; absent from the connected project's migration history. Requires exact target identification, Testnet/Mainnet history reconciliation, disposable PostgreSQL 17 rehearsal, security-definer ACL review and explicit operator approval.
- **Remote-push schema proposal:** still separate proposal-only SQL. The live project does not have the push tables. It must be reviewed independently from the social pagination migration; do not combine or apply them speculatively.
- **Edge Function:** no deployed functions were returned for the only connected project. The available Supabase connector in this workspace provides read/list operations but no Edge Function deploy or secret-write action. The local Supabase CLI is not installed.
- **Secrets:** no VAPID, subscription-encryption or worker secret was configured or changed. Values must be generated and set directly in the correct Supabase and Vercel environments, never committed or pasted into source files/chat. Keep `WEB_PUSH_SENDER_ENABLED=false` until the health handshake and scheduler are verified.
- **Cron:** `pg_cron` and `pg_net` are not installed on the connected project; Vault is installed. The scheduler proposal remains unexecuted. Enable only after the Edge Function and schema are ready, and audit who can read `net.http_request_queue`, because Supabase documents that decrypted request headers remain queued until transmission.
- **Deno:** Deno is not installed. An attempted official binary reachability check could not resolve `github.com` in this environment, so `deno.lock` could not be generated and `deno check` could not run. Do not fabricate a lockfile; generate it with the pinned worker dependency in a network-enabled Deno environment and commit the resolved lock.
- **Two-device acceptance:** the operator harness is present but was not run. No authenticated test cookies, safe dedicated test notification ID or deployed endpoint were supplied. Do not share session cookies in chat. Run it from a trusted operator shell using environment variables, then perform the physical browser push/account-switch checklist on two devices and a separate account.

## Supabase platform research applied

- Current Supabase scheduling guidance uses `pg_cron` with `pg_net` to invoke Edge Functions and recommends storing credentials in Vault. Supabase also warns that decrypted request headers remain in `net.http_request_queue` until transmission; access to that queue must be reviewed. See [Scheduling Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions).
- Current Edge Function security guidance requires `verify_jwt = false` for service-to-service calls using a secret API key on `apikey`; the worker still performs its independent high-entropy Bearer-secret check. See [Securing Edge Functions](https://supabase.com/docs/guides/functions/auth).
- Supabase CLI v3 now defaults database commands to local targets and requires explicit `--remote` for hosted operations; hosted mutations require confirmation. Any future operator script must pin/review the CLI version, explicitly identify the project ref and use the correct remote flag. See [CLI v3 migration guidance](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3).
- Deno's official dependency guidance is to commit `deno.lock` and use frozen installs/checks in CI. See [Deno dependency management](https://docs.deno.com/runtime/packages/) and [deno check](https://docs.deno.com/runtime/reference/cli/check/).

## Verification

- RUN567 push-delivery-policy runtime test: 32/32.
- RUN567 activation-readiness source contract: 15/15.
- RUN566 notification delivery/history regression: 114/114 after the new worker policy assertions.
- RUN566 push envelope/VAPID runtime invariants: 14/14.
- RUN566 history cursor runtime invariants: 6/6.
- Full `npm run verify:static`: passed, including RUN565 90/90, RUN566 114/114, RUN567 15/15 and the RUN567 32/32 runtime policy test.
- `npm run prebuild -- --dry-run`: 538 checks discovered; dry-run only. Dependency-lock integrity, documentation hygiene, project truth 11/11, release hygiene 17/17 and migration inventory synchronization passed.
- Edge Function TypeScript syntax/transpilation: zero diagnostics across `index.ts`, `crypto.ts` and `delivery-policy.ts`; this is not Deno semantic typechecking.
- Supported Node 24.15.0 semantic typecheck, ESLint and Next.js production build: not run; this workspace has Node 22.16.0 and no installed project dependencies.
- Deno lock generation and Deno typecheck: not run because Deno is unavailable and outbound binary download resolution failed.
- No migration, secret, extension, Edge Function, Cron job, Git or Vercel deployment mutation was performed.

## Source-of-truth and release decision

RUN567 (`0.338.220`) is a review candidate derived from RUN566. RUN547 (`0.338.200`) remains the user's accepted source-of-truth archive. The connected Supabase project is not identified as Testnet or Mainnet and is not safe to mutate on the available evidence. Remote push remains disabled. Production remains **NOT APPROVED**.
