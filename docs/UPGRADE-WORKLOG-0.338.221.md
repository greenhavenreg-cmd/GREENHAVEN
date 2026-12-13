# Upgrade worklog — 0.338.221 RUN568

## Implementation sequence

1. Used the supplied Vercel deployment log as the exact failure report; confirmed the prebuild checks and Next.js compilation had completed before TypeScript validation failed.
2. Opened the RUN567 source archive and inspected `supabase/functions/notification-push-worker/crypto.ts` at the reported AES-GCM key-import line.
3. Confirmed the compiler complaint: `Uint8Array<ArrayBufferLike>` is not accepted as a `BufferSource` by the strict Web Crypto DOM declarations.
4. Added `toOwnedArrayBuffer`, which copies bytes into a newly allocated `ArrayBuffer` rather than forwarding a view with an `ArrayBufferLike` backing store.
5. Applied the helper to the raw AES-GCM key, IV, authenticated additional data and ciphertext-plus-tag input.
6. Preserved the `v1` envelope layout, 12-byte IV check, 16-byte tag check, 128-bit GCM tag, and exact `greenhaven:web-push-subscription:v1` authenticated-data string.
7. Added a focused RUN568 source-contract checker and registered it in both `verify:static` and `prebuild:checks`.
8. Bumped package, lockfile, app release identity, source-truth records and verified manifest to `0.338.221`; kept RUN547 as the accepted baseline.
9. Updated cumulative release assertions to validate the current candidate while retaining historical RUN567 references in historical records.
10. Re-ran the focused source, runtime, strict TypeScript and documentation/release-integrity checks; recorded remaining full-build and live-infrastructure limitations.

## Verification evidence

- RUN568 Web Crypto BufferSource source contract: 7/7 passed.
- RUN566 push envelope/VAPID runtime invariants: 14/14 passed.
- RUN567 push delivery-policy runtime invariants: 32/32 passed.
- TypeScript 5.8.3 focused strict check of `supabase/functions/notification-push-worker/crypto.ts`: passed with no diagnostics.
- Dependency-lock integrity, documentation hygiene and project-truth checks: passed.
- Full `npm run verify:static`: passed, including cumulative release and notification regression checks. An initial run exposed stale RUN301 worklog-shape assertions; the worklog was expanded to satisfy the existing required evidence structure, then the full suite passed.
- `npm run prebuild -- --dry-run`: 539 checks discovered; dry-run only.
- Source-only verification scope: this does not establish a successful full Next.js build or live push delivery.

## Runtime and release boundary

The project requires Node.js 24.15.0 (`.nvmrc` and `engines.node`); the available local runtime is Node 22.16.0. The archive has no installed `node_modules`, so a full dependency-backed semantic project typecheck, ESLint run and Next.js production build are not claimed. No Deno lockfile generation/check, Supabase migration, secret change, Edge Function deployment, Cron activation, Git push or Vercel deployment was performed. RUN547 remains the accepted source of truth; RUN568 is a review candidate only; production remains **NOT APPROVED**.
