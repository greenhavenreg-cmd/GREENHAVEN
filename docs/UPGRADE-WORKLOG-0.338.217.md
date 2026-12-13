# Upgrade worklog — 0.338.217 / RUN564

Parent: RUN563 (`0.338.216`). RUN547 remains the accepted source of truth.

Audited the notification bell, overlay, category list, threads, read and dismiss actions, mark-all flow, source aggregation, deep links, preferences, push surfaces and authenticated server endpoints. Added independent health reporting for unified, social, economy and announcement stores so partial source outages cannot be presented as a fully synchronized notification centre. Replaced the unconditional “Up to date” label with explicit sync state. Preserved last-known rows, account-switch invalidation, canonical server read writes, mark-all single-flight behaviour and existing navigation/security boundaries.

Added a twelve-area, 120-control source contract and a 15-invariant runtime test for the source-health summarizer. No schema or migration change.

`npm run verify:static` passed; the prebuild dry-run discovered 532 checks. Dependency-lock integrity, documentation hygiene and project truth (11/11) passed. Modified TS/TSX transpilation diagnostics: zero. Full Node 24.15.0 semantic typecheck, lint, production build and browser/device acceptance remain outstanding. Remote push operational status is not claimed. No remote deployment, Git push, Supabase mutation, migration application or secret change. Production remains NOT APPROVED.

## Coordinated implementation steps

1. Opened and validated the user-supplied RUN563 archive as the working parent.
2. Traced the bell's four independent notification source requests and their response contracts.
3. Reviewed account-switch aborts, request-generation checks and retained durable-row behaviour.
4. Audited category buckets, priority filters, thread grouping and progressive list rendering.
5. Reviewed per-item read writes, retry affordance, local dismissal and mark-all single-flight writes.
6. Audited deep-link resolution, sanitization and destination dispatch.
7. Reviewed authenticated notification list/read routes, bounded request bodies and rate limiting.
8. Added a pure four-source health policy and explicit partial-sync/offline/unavailable UI states.
9. Added twelve-area source controls and runtime invariants, then repaired the older RUN504 outage checker to assert the new four-source contract.
10. Updated release metadata and documentation while retaining RUN547 as the accepted baseline.

Verification was performed at **source-only verification scope** in this workspace. The available Node runtime is below the project's required Node.js 24.15.0, and dependencies are not installed; therefore full semantic typecheck, lint and production build are not claimed.
