# RUN642 — Community and social integrity (2026-12-07)

## Scope

RUN642 is a focused cross-surface integrity pass over Community membership projections and social relationship interactions. It builds on RUN641 rather than replacing its messaging lifecycle work.

Covered surfaces:
- Community directory and authenticated membership enrichment.
- Community board reads and membership authorization.
- Follow status, follower/following lists and follow notifications.
- Mute and restrict relationship mutations.
- Comment, mention and post-reaction notification persistence contracts.
- Shared actor/target identity validation and notification deduplication.

## Implemented

1. Follow-list reads now use a durable, fail-closed rate-limit bucket.
2. Follow target status rejects overlong and control-character identifiers while still allowing a viewer to inspect their own profile relationship state.
3. Follow reads return `503` when the social store or canonical list RPC is unavailable. They no longer convert an outage into a successful empty relationship graph.
4. Follow list identifiers are normalized, deduplicated and bounded before response projection.
5. Follow notification creation is awaited and its persistence result is exposed separately as `notificationRecorded`. A successful relationship write is not rolled back or falsely reported as failed if notification persistence is degraded.
6. Mute and restrict now share the canonical strict target-user validator and human-readable validation errors.
7. Restrict mutations use durable fail-closed rate limiting instead of a local fail-open fallback, and the response reflects the durable RPC state.
8. Authenticated Community directory reads now fail with `503` when the membership enrichment read is unavailable. The endpoint no longer silently returns public rows with `viewerIsMember: false` when it could not determine membership.
9. Community board reads retain authenticated, durably rate-limited access and server-side membership enforcement.
10. Block, mute and restrict lists now have authenticated, bounded, rate-limited server reads; failed reads are explicit outages rather than empty privacy lists. Mute reads use the existing service-role SELECT grant; block and restrict reads use new narrowly scoped service-role-only SECURITY DEFINER RPCs so no direct table privilege is widened.
11. The new block/restrict list RPC migration is REVIEW_REQUIRED and unapplied; disposable PostgreSQL ACL/RLS tests are included.
12. The social client and context hydrate durable block/mute/restrict lists, preserve last-known cached privacy state during outages, and fence responses against account changes.
13. A dedicated RUN642 contract suite is registered in both `verify:static` and `prebuild:checks`.

## Preserved boundaries

- Actor IDs remain session-derived; client-supplied actor/follower IDs are ignored.
- Community membership and Community Chat membership remain separate authorities.
- Follow, mute and restrict are social relationship state only; no wallet, reward, membership entitlement or financial ledger mutation is introduced.
- Social notification creation remains informational and deduplicated. It does not credit GHC/Pi.
- Public Community discovery remains distinct from private membership enrichment.

## Validation

- RUN642 focused contract: 35/35 passed.
- Inherited Community directory/production/depth checks: RUN542 14/14, RUN543 26/26, RUN544 37/37, RUN546 40/40, RUN547 52/52, RUN557 61/61 and RUN616 12/12 passed in this work session. RUN554 profile readiness was re-run after updating current-source documentation: 80/80; RUN550 composer/community hardening: 18/18; RUN624 post-detail action parity: 11/11.
- RUN552 composer readiness: 27/27; RUN553 composer second pass: 55/55; RUN555 profile editor: 20/20; RUN556 profile/community: 20/20; RUN624 post detail action parity: 11/11.
- Two inherited documentation assertions are stale in this candidate: RUN550 expects the six-item navigation statement in `docs/PROJECT_TRUTH.md`, and RUN554 expects its historical review-candidate marker. They are corrected in the current project-truth document for RUN642; no product-code defect was indicated by those failures.
- Not run: full TypeScript typecheck, Next production build, live PostgreSQL/Testnet exercise, multi-account browser acceptance, Pi Browser acceptance, GitHub push or Vercel deployment.

## Release status

RUN642 (`0.338.254`) is a source-only review candidate. RUN547 (`0.338.200`) remains the user's accepted baseline. No database migration was applied for this pass. The new privacy-list RPC migration is review-required and unapplied. This work does not certify production readiness.

## Expanded verification update

- The complete repository static verification runner reached `=== Static verification PASSED (63/63) ===` on Node 22.16.0 after both RUN641 and RUN642 migrations were classified REVIEW_REQUIRED. The command wrapper timed out after the pass marker, but the log confirms the final pass and no verification process remained running afterward.
- Across the 28 focused suites executed for this pass, 871 assertions/controls passed, including RUN642 35/35, RUN641 30/30, RUN640 14/14, RUN639 27/27, the Community/Profile/Discovery suites, notification hardening and delivery-history suites, and matching outbox checks.
- `check:doc-hygiene`, `check:release-hygiene` and `check:migration-inventory` passed after the current documents and generated migration inventory were synchronized.
- Full Node 24.15.x typecheck and Next.js production build remain unrun because this working container has Node 22.16.0 and no installed `node_modules` tree. TypeScript transpile syntax checks passed for every changed TypeScript/TSX file.

The RUN642 privacy-list migration `20261207120000_run642_social_privacy_list_rpcs.sql` is REVIEW_REQUIRED and unapplied. Block/restrict list APIs return `503` with the migration reference until it is installed; cached privacy lists remain in place during the outage.
