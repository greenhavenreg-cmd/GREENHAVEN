# GREENHAVEN upgrade worklog — 0.338.285 / RUN735 release-contract repair

**Source archive:** `GREENHAVEN-0.338.285-RUN735-RUN300-README-IDENTITY-FIX-2026-12-13.zip`  
**Candidate:** RUN735, derived from the RUN734/RUN733R2 candidate chain.  
**Disposition:** Source-only candidate. No GitHub push/merge, Vercel deployment or environment mutation, Supabase migration, wallet transaction, payout or Mainnet activation was performed while preparing this worklog.

## Scope

This worklog records only changes and verification supported by the RUN735 source and supplied Vercel build evidence. It does not certify the full release suite or claim that outstanding live-environment gates have passed.

## Implemented in the candidate chain

- Preserved package version `0.338.285` and synchronized the package, lockfile and in-app release identity.
- Corrected the stale README release identity so it identifies `0.338.285` and the RUN735 review candidate.
- Corrected the current source-of-truth/release documentation so the RUN578 foundation contract identifies the active candidate while retaining RUN547 as the accepted baseline.
- Preserved the release guard requiring production status to remain `NOT APPROVED` and Mainnet migration/payout boundaries to remain manually gated.
- Retained Testnet-only A2U configuration and Mainnet-disabled withdrawal policy; this documentation repair does not change runtime payment behavior.
- Added this version-specific worklog because the Phase 24 release-review gate requires `docs/UPGRADE-WORKLOG-${package.version}.md`.

## Verification evidence

The following results were verified against the RUN735 source archive:

- RUN578 Phase 1 foundation contract: 20/20 passed.
- RUN300 release integrity contract: 22/22 passed.
- ZIP integrity: passed.

The supplied Vercel log reports prebuild checks 1–352 passed and stopped at check 353 because this version-specific worklog was absent from the deployed source. That run did not evaluate checks 353–663 or complete the production build.

## Remaining verification and operational boundaries

- Full 663-check Vercel prebuild suite: not yet verified end-to-end for this candidate.
- TypeScript, lint and production build: not certified.
- Node 24.15.0 CI contract: the supplied Vercel environment reports Node 24.24.0; exact Node 24.15.0 verification remains separate.
- Testnet A2U: no successful live payout is established by these source checks; credential/scope alignment and a controlled Testnet transaction still require verification.
- Mainnet: Pi withdrawals remain disabled pending explicit owner approval. No Mainnet Portal exposure or database mutation is authorized.
- Supabase migration application, financial ledger changes, payout execution and production deployment: not performed or approved.

## Release decision

RUN735 remains a source candidate, not a build-certified or deployment-approved release. Rerun the Phase 24 checker, then the complete 663-check suite and remaining build/runtime acceptance. Do not infer deployment readiness from targeted documentation checks.
