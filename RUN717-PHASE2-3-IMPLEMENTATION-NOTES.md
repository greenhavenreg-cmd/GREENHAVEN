# RUN717 — Phase 2/3 implementation notes

## Changes in this candidate
- Added a real responsive Jobs & Opportunities discovery screen and wired it into the ecosystem directory.
- Added a responsive GH Education discovery screen and wired it into the ecosystem directory.
- Both screens support search, refresh, loading, error and empty states; they do not invent listings.
- The screens query `/api/ecosystem/jobs` and `/api/ecosystem/courses` respectively. The current source tree does not include those endpoints; HTTP 404/501 is presented as an explicit unconnected-catalog state. The backend contracts, persistence, application/enrollment flows therefore remain incomplete and are release blockers.
- Existing Events discovery/RSVP implementation is retained. Wallet ledger and payment logic are unchanged.
- Education and Jobs are available as discovery surfaces, but course enrollment and job applications are not claimed to work until backend APIs and authorization contracts exist.

## Validation status
- Source changes were reviewed for wiring and no-fake-data behavior.
- Full TypeScript, ESLint, Node 24 prebuild, Next production build, authenticated browser testing and endpoint contract tests have not been run in this environment.
- This is not a production-approved or fully complete release. Do not push to `main` or deploy financial changes based on this candidate.
