# Mainnet log and live-database audit — 2026-12-10

## Scope and evidence window

This review covers only the designated Mainnet lane:

- GitHub repository: `greenhavenreg-cmd/GREENHAVEN`, branch `main`
- Vercel Production project: `greenhaven` (`prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti`)
- Verified Production alias: `https://greenhaven-mauve.vercel.app`
- Supabase project: `GH Connect Mainnet Supabase` (`zvxymzwahfafeuyxvpzz`)

Supabase unified logs were queried read-only for 2026-12-09 19:53 UTC through 2026-12-10 19:53 UTC. Vercel runtime-error clusters were checked over seven days; individual Production warning/error logs were checked over the latest 30 minutes. The one-hour Vercel log query was rejected because the current Hobby retention window is shorter; this is a retention limitation, not evidence that the omitted period was clean.

No Testnet project, branch, database, or environment was changed.

## Release and build status

- Mainnet RUN667 documentation-index contract was corrected on `main`.
- GitHub CI for commit `560f04329bf76261183ff90169059934621729ef` passed.
- The official `greenhaven` Production deployment for that commit reached `READY`, with alias `greenhaven-mauve.vercel.app`.
- Its prebuild completed all **628/628** checks; Next.js compilation succeeded; deployment completed.
- The baseline dependency audit for commit `560f04329bf76261183ff90169059934621729ef` reported **23 findings** (2 critical, 14 high, 6 moderate, 1 low).
- Mainnet dependency-remediation PR #2 was merged to `main` as commit `73c145525e5c004fce2853c11c1bc5b92e2c76ae`. The final audit on the merged change set reports **zero known vulnerabilities**.
- The merged PR passed reproducible npm audit, static verification, database RLS coverage, security-definer ACL checks, typecheck, lint, production safety scan, and production build.
- The official Vercel Mainnet Production deployment for commit `81e639fdcb0039d296d13c135ec5ce922386c619` reached `READY` and owns the `greenhaven-mauve.vercel.app` alias. The dependency-remediated Mainnet source is therefore deployed to the verified production alias.

## Dependency-maintenance warnings

The Mainnet CI install log also reported the deprecated legacy Pi backend dependency chain (`stellar-sdk`, `stellar-base`, and `js-xdr`) and `eslint@9.39.5`. The dependency remediation keeps the Pi integration API-compatible while replacing the vulnerable nested Axios/TOML packages; it does not silently replace the Pi SDK.

ESLint 9.39.5 is outside the ESLint team's supported release lines (v9 reached EOL on 2026-08-06). The current `eslint-config-next@15.5.29` lockfile peer range is `^7.23.0 || ^8.0.0 || ^9.0.0`, so forcing ESLint 10 into this Next 15 patch would violate the declared peer contract. Track a separate, tested Next 16 / ESLint 10 migration rather than mixing that major toolchain change into the security patch. References: [ESLint version support](https://eslint.org/version-support/) and [eslint-config-next 15.5.29](https://www.npmjs.com/package/eslint-config-next/v/15.5.29).

## Supabase log summary

The 24-hour unified log query returned these source/severity groups:

| Source | Severity | Events |
| --- | --- | ---: |
| postgrest_logs | INFO | 1,053 |
| postgres_logs | LOG | 209 |
| pgbouncer_logs | INFO | 98 |
| auth_logs | INFO | 41 |
| edge_logs | INFO | 26 |
| postgres_logs | WARNING | 16 |
| postgres_logs | ERROR | 15 |
| realtime_logs | INFO | 9 |
| storage_logs | INFO | 7 |
| auth_logs | WARNING | 6 |
| postgres_logs | FATAL | 4 |
| realtime_logs | WARN | 1 |

### Confirmed application-to-database mismatch

There were **11 HTTP 404 responses** from Mainnet server-side Node requests:

- 6 calls to `POST /rest/v1/rpc/gh_security_event_append`
- 5 calls to `POST /rest/v1/rpc/gh_security_rate_limit_consume`

Read-only catalog checks confirmed that both RPCs and their backing tables (`gh_security_events` and `gh_security_rate_limit_buckets`) are absent from the live Mainnet database. The corresponding source migration `20261023040002_gh_security_control_plane_v2.sql` is classified `REQUIRED` but is not present in Mainnet migration history. The follow-up `20261101010001_gh_security_control_plane_retention.sql` is classified `REVIEW_REQUIRED` and is also unapplied.

The current server implementation fails closed when the durable rate-limit RPC is unavailable for protected routes; it does not silently downgrade those routes to a per-instance limiter. Security-event telemetry is best-effort and does not turn an otherwise valid request into a 5xx response. Therefore the mismatch is fail-closed, but it can block protected operations and drops the associated security-event records until the required database capability is installed.

**Required remediation:** complete a targeted Mainnet source-to-live schema review and disposable PostgreSQL rehearsal for the REQUIRED control-plane migration, then obtain explicit Mainnet database-change approval before applying it. Review the retention migration separately. Do not run `supabase db push`, bulk replay, or migration-history repair while the Mainnet database remains on HOLD.

### Management/API SQL errors versus application failures

The 15 Postgres ERROR records in this window were logged under `application_name=mgmt-api`, not the GreenHaven application connection. They include failed management SQL attempts involving function signature/default changes (`42P13`), malformed SQL (`42601`), missing migration/catalog relations (`42P01`), and an ambiguous concatenation operator (`42725`). The repeated transaction warnings (`25001` / `25P01`) were also from `mgmt-api`.

Four `FATAL` records saying `terminating connection due to administrator command` were clustered around 2026-12-09 23:37 UTC, near the project provisioning/restart window. Separate platform maintenance/exporter records reported missing Realtime catalog objects during that same startup window. These are not evidence of a recurring GreenHaven application crash.

### Auth and Realtime warnings

- Six Auth warnings report that `GOTRUE_JWT_ADMIN_GROUP_NAME` and `GOTRUE_JWT_DEFAULT_GROUP_NAME` are unsupported by the current Supabase GoTrue service and will be removed. These names are absent from the repository source and templates; verify the Supabase Auth project-level configuration and remove them there if they are still configured. No Auth setting was changed in this review.
- One Realtime warning reported `Database supervisor not found for tenant` at 2026-12-10 04:39 UTC. It was isolated in this window; the project currently reports `ACTIVE_HEALTHY`.

## Supabase advisor findings

The current advisor checks completed:

- **Security:** one INFO finding — `public.gh_company_revenue_events` has RLS enabled with no policies. This is intentional in its source migration: table access is revoked from API roles and writes are designed to use a privileged server-side function. Do not add client policies just to silence the linter.
- **Performance:** one WARN group with 20 findings for duplicate permissive policies on `public.ghc_global_emission_demand`; six unindexed foreign keys; and 148 indexes reported unused.
- **Health:** no findings.

The two policies on `ghc_global_emission_demand` were inspected. Both are identical deny-all policies (`roles={public}`, `cmd=ALL`, `qual=false`, `with_check=false`). The source migration defines `ghc_global_demand_no_client`; the additional `ghc_global_emission_demand_no_client` policy is not present in source. This is redundant policy evaluation, not an observed client-access opening. Remove only the redundant policy through a reviewed migration after the Mainnet schema gate is cleared.

Do not automatically drop the 148 unused indexes: low observed usage is not proof that an index is unnecessary. Review workload and query plans before removal. The six foreign-key index recommendations are on `gh_call_sessions(conversation_id)`, `gh_marketplace_offers(converted_order_id)`, `gh_marketplace_offers(variant_id)`, `gh_post_comments(parent_id)`, `gh_saves(post_id)`, and `ghc_connection_contexts(request_id)`. Review query plans and write/delete patterns, then add the indexes through a reviewed migration if appropriate.

## Vercel runtime logs

- The official Mainnet project reported no runtime-error clusters in the previous seven days.
- The latest 30-minute Production error/fatal query returned no entries.
- The latest 30-minute Production warning query returned no entries.
- A one-hour individual-log query was unavailable because of Hobby-plan retention.

## Actions taken and boundaries

- Corrected the Mainnet RUN667 documentation-index contract.
- Added a Mainnet source-archive workflow that creates a commit-specific ZIP and SHA-256 sidecar on every push to `main`.
- Opened a dedicated Mainnet dependency-remediation PR and added a verification workflow that runs with Node 24.15.0, regenerates the lockfile, audits dependencies, typechecks, lints, and builds.
- Read-only Supabase catalog, migration-history, advisor, and log queries were used to confirm the live database findings.
- No Supabase schema, migration history, Auth configuration, credentials, money movement, or database data was changed.

## Outstanding Mainnet acceptance gates

1. Continue monitoring the verified Production alias `greenhaven-mauve.vercel.app` for runtime regressions after the dependency deployment.
2. Review and rehearse the REQUIRED durable security-control-plane migration; keep the retention migration separate until its REVIEW_REQUIRED gate is satisfied.
3. Remove the unsupported GoTrue environment settings at the Supabase Auth configuration layer, if confirmed present.
4. Prepare a reviewed cleanup migration for the duplicate deny-all policy and assess the six foreign-key indexes.
5. Plan the separate Next.js 16 / ESLint 10 major toolchain migration; do not force it into the completed security patch.
6. Re-run Supabase advisors and the full Mainnet runtime/log audit after approved database changes.
7. Keep Mainnet on HOLD until the remaining source-to-live migration, database, and production acceptance gates are complete.
