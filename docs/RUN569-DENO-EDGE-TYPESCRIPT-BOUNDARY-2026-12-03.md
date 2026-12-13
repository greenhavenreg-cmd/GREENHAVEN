# RUN569 — Deno Edge Function / Next.js TypeScript Boundary Repair

**Package:** `gh-connect@0.338.222`  
**Parent:** RUN568 (`0.338.221`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** Review candidate; production **NOT APPROVED**.

## Triggering evidence

The supplied RUN568 Vercel log confirms all 539 prebuild checks passed and Next.js webpack compilation succeeded. Type validation then failed at `supabase/functions/notification-push-worker/index.ts:1` because the Next.js TypeScript project could not resolve the bare `web-push` import.

## Root cause and correction

The notification sender is a Supabase Deno Edge Function, not a Next.js application module. Its directory already contains `deno.json`, which maps the bare `web-push` specifier to the pinned `npm:web-push@4.0.0` package. The root `tsconfig.json` used a broad `**/*.ts` include, unintentionally pulling this Deno-only entrypoint into Next.js type validation, where the Deno import map is not used.

RUN569 adds the exact `supabase/functions/notification-push-worker/**` directory to the root TypeScript `exclude` list. The Deno import map, pinned package version, worker import, VAPID setup and `sendNotification` implementation are unchanged. TypeScript strictness and module resolution are not weakened. This cleanly separates the Next.js app compilation boundary from the Edge Function's Deno dependency-resolution boundary.

## Verification

- RUN569 source-contract checker: registered in `verify:static` and `prebuild:checks`.
- The checker asserts the exact TypeScript exclusion, pinned Deno npm import, unchanged worker alias and push sender entrypoints, and absence of selected TypeScript escape hatches.
- Full dependency-backed Next.js build and Deno typecheck must be confirmed by the supported Node 24.15.0 / Deno deployment environments; neither is claimed from this source-only workspace.

## Release boundary

No dependency was added to the Next.js package, no lockfile package graph was altered beyond the package version metadata, and no crypto, notification delivery, API, database or migration behavior was changed. No Supabase mutation, Edge Function deployment, Cron activation, secret change, Git push or Vercel deployment was performed. RUN547 remains the accepted source of truth; RUN569 is a review candidate only. Production remains **NOT APPROVED**.
