# Upgrade worklog — 0.338.254 RUN642

1. Audited the inherited Community and social API contracts before changing behavior.
2. Hardened follow reads with durable rate limiting and explicit unavailable responses.
3. Normalized and bounded relationship identifiers returned from the canonical follow list RPC.
4. Awaited follow notification persistence and surfaced its result independently of the durable relationship mutation.
5. Unified mute and restrict target validation with the shared relationship-integrity policy.
6. Changed restrict rate limiting to fail closed when the durable control plane is unavailable.
7. Changed authenticated Community directory membership enrichment to fail closed rather than silently mislabel membership.
8. Added authenticated block, mute and restrict list APIs, client readers and account-fenced context hydration.
9. Added 35 RUN642 static contract assertions and registered them in static and prebuild verification.
10. Preserved Community Chat separation, server-authoritative membership, privacy, and financial boundaries.

Validation and limitations are recorded in `RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md`. This is source-only work; it has not been deployed or tested against the live Testnet database.


Source-only verification scope: this candidate was checked on Node 22.16.0, while the required production runtime is Node.js 24.15.0. Full typecheck/build and live database/device acceptance remain open.

11. Re-ran the full repository static verification and obtained the explicit `PASSED (63/63)` marker; completed 28 focused suites with 871 passing assertions/controls.
12. Reconciled historical release-contract checks so they verify the current RUN642 source candidate while preserving historical records as lineage evidence.
13. Regenerated the migration inventory and manifest; the repository contains 267 migrations and 177 executable GreenHaven tables in source. The RUN641 and RUN642 migrations are REVIEW_REQUIRED and unapplied.

14. Corrected block/restrict list reads to use service-role-only SECURITY DEFINER RPCs instead of direct REST reads, to keep both privacy projections behind actor-bound server-only functions; the restrict table lacks a direct server read grant, and no direct table privilege is broadened. Added a REVIEW_REQUIRED migration and disposable PostgreSQL ACL/RLS acceptance test without widening table grants.
