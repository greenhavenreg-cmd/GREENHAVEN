# CURRENT BUILD CONTEXT — 0.338.222 RUN569 (2026-12-03)

**Current source version:** `0.338.222` (RUN569 review candidate; accepted archive remains RUN547). **Current review candidate:** `gh-connect@0.338.222` (RUN569), derived from RUN568 (`0.338.221`). RUN547 (`0.338.200`) remains the user's accepted source archive. RUN557 (`0.338.210`) profile/Community hardening remains part of the historical release lineage. Historical migration/programme closeout references RUN447 and RUN443 remain preserved and do not override this baseline. The harmonized programme remains `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md` (RUN385 historical increment).

## RUN569 Deno Edge Function / Next.js TypeScript boundary repair

Current candidate: `gh-connect@0.338.222` (RUN569), derived from RUN568 (`0.338.221`). The supplied Vercel log showed Next.js type validation traversing the Supabase Deno worker and failing to resolve its `web-push` import. The worker's existing Deno import map already pins `npm:web-push@4.0.0`; root `tsconfig.json` now excludes only that Deno Edge Function directory from the Next.js app project. Strict TypeScript settings and worker runtime behavior are unchanged. RUN547 remains accepted; production NOT APPROVED.

RUN568's Web Crypto `BufferSource` correction remains in the parent candidate; its owned-ArrayBuffer helper preserves the existing AES-GCM envelope contract.
