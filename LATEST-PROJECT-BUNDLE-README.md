# GreenHaven current source bundle — RUN576

Parent: `GREENHAVEN-0.338.224-RUN575-SEARCH-FILTER-UNIFICATION-2026-12-03.zip`.

RUN576 adds a strict deployment preflight after the supplied Vercel log reported the RUN562 onboarding gate at 109/110. The exact RUN575 archive reproduces at 110/110, so the new gate diagnoses source/lock/release/runtime/config drift without relaxing onboarding controls. See `docs/RUN576-VERCEL-DEPLOYMENT-PREFLIGHT-2026-12-03.md`.

This is a review candidate, not production approval. RUN547 remains the accepted baseline. Full Node 24.15.0 prebuild/typecheck/lint/Next.js build and browser/device acceptance remain outstanding. No hosted database, GitHub or Vercel changes were made.
