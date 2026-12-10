# Upgrade worklog — 0.338.232 / RUN600

**Date:** 2026-12-03  
**Parent:** RUN599 / 0.338.231  
**Scope:** Phase 9 — privileged control-plane audit attribution  
**Status:** Source candidate only; production NOT APPROVED.

## Completed implementation

1. Inspected the RUN599 archive as the current working source candidate.
2. Traced the Treasury case route, case store, operator-key verifier, operator audit principal and mounted Treasury UI.
3. Identified that the Treasury case endpoint trusted a caller-provided `actor` label in audit history.
4. Changed the endpoint to assign the established server-side `service:operator-key` audit principal.
5. Removed the unverifiable operator-name input from the Treasury UI and replaced it with explicit attribution-boundary copy.
6. Preserved operator-key authorization, bounded request parsing, field limits, status/priority allowlists and private no-store responses.
7. Added RUN600's 10-point source-contract regression checker and registered it in `verify:static`.
8. Reconciled stale Phase 1 architecture checks so package/release metadata is dynamic and API inventory accepts additive route growth without weakening unresolved-import/cycle checks.
9. Reconciled stale RUN561 and RUN477 regression assertions with the current package version and transactional matching outbox implementation.
10. Updated README, project truth, source-of-truth, current build context and verified manifest to identify RUN600 / 0.338.232 while retaining RUN547 as the accepted user-designated baseline.

## Verification

- RUN600 operator audit identity: 10/10 source checks.
- RUN585 architecture gate: 17/17 after dynamic release/inventory reconciliation.
- RUN561 membership benefit integration: 130/130.
- RUN300 release integrity: 22/22.
- Phase 9 focused membership, wallet, Pi intent, settings, marketplace, seller, variants, fulfilment, charity and creator-commerce gates were run; individual results are recorded in the execution log and must be repeated as part of the final combined suite.
- Full `npm run verify:static` was attempted repeatedly. It exposed and prompted repairs to stale release-version assertions, API inventory assumptions, RPC source-gap entries, migration table counts, documentation registration and release truth. The latest full attempt exceeded the 300-second execution window before returning an exit code; the full suite is therefore NOT recorded as passed. Focused Phase 7/8/9 gates and repository consistency checks were rerun separately and passed.

## Acceptance boundaries

This is source-level verification only, not runtime or production certification.

Node.js 24.15.0 is required by the project. This environment currently provides Node.js 22.16.0 and the dependency-backed toolchain is not installed. No supported-runtime typecheck, lint or Next production build is claimed. No database migration was applied; all migrations remain deferred until after Phase 10. No live Testnet, production, wallet, payment, Pi provider, GitHub or Vercel mutation was performed.

## Next Phase 9 work

Continue with verified operator human identity and step-up, privileged route inventory, audit event coverage, governance/report case lifecycle, analytics event taxonomy/privacy, operational health/worker queue visibility, support/legal content governance and incident runbooks. A shared operator key is a service credential, not an individual identity.
