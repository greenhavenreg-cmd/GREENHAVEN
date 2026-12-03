# Upgrade worklog — 0.338.222 RUN569

## Implementation sequence

1. Used the supplied RUN568 Vercel log as the exact failure evidence: prebuild 539/539 and webpack compilation passed; Next.js type validation then failed resolving `web-push` from the Deno worker entrypoint.
2. Inspected `package.json`, `package-lock.json`, root `tsconfig.json`, the worker `index.ts`, and `supabase/functions/notification-push-worker/deno.json` in the RUN568 source tree.
3. Confirmed `deno.json` already pins `web-push` to `npm:web-push@4.0.0`; the root Next.js TypeScript include pattern was unintentionally traversing the Deno-only worker.
4. Added the exact worker directory to `tsconfig.json` `exclude`, preserving the Deno import-map alias and all worker runtime code.
5. Added a RUN569 source-contract checker and registered it in both static and prebuild check chains.
6. Added a narrow regression checker proving the Deno import-map boundary remains explicit and the worker continues to expose its VAPID and send operations.
7. Registered the checker in the cumulative static verification and prebuild check manifests.
8. Synchronized package and lockfile version metadata, app release identity, source-truth records and verified manifest to `0.338.222`; RUN547 remains the accepted baseline.
9. Re-ran the focused boundary, documentation hygiene, dependency-lock integrity and project-truth checks; recorded their results and limitations.
10. Preserved the source-only verification scope and production no-go status; did not deploy or mutate connected infrastructure.

## Verification evidence

- Source-only verification scope: the targeted TypeScript configuration and Deno import-map boundary are checked statically; this is not a substitute for the Vercel Next.js type-validation run or Deno runtime typecheck.
- RUN569 Deno/Next.js TypeScript boundary checker: 6/6 passed.
- Full `npm run verify:static`: passed after correcting the current-build-context/worklog evidence contract; cumulative suite includes RUN561–RUN569 notification and release checks.
- Full Next.js production build: not run locally; available Node runtime is below the project's Node 24.15.0 requirement and `node_modules` is absent. Current local Node runtime: 22.16.0.
- Deno typecheck: not run; Deno is unavailable in the local workspace.

## Runtime and release boundary

This source-only candidate does not prove a successful Vercel build or deployed Edge Function. No migration, Supabase mutation, Edge Function deployment, Cron activation, secret change, Git push or Vercel deployment was performed. RUN547 remains the accepted source of truth; RUN569 is a review candidate only; production remains **NOT APPROVED**.
