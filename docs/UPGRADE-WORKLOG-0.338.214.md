# Upgrade worklog — 0.338.214 / RUN561

- Parent: RUN560 `0.338.213`.
- Consolidated Free/VIP/VVIP numeric benefit limits into `lib/membership-entitlement-catalog.ts`; membership-domain plan definitions now consume the shared values.
- Added `lib/server/membership/benefit-snapshot.ts` for durable membership resolution, expiry handling, canonical entitlement projection, release-state reporting and monotonic tier comparison.
- Added authenticated `GET /api/membership/benefits`, with private no-store headers and 503 on authoritative-store failure.
- Added 130-control RUN561 source contract across thirteen membership and Community areas, ten controls per area.
- Added runtime tests for entitlement coverage, VVIP superset, monotonic plan limits and conservative feature rollout states.
- Retained fail-closed behavior for utility effects without durable activation; did not charge for unfinished features.
- No migration, database mutation, remote push, deployment or secret change.
- RUN547 remains accepted; RUN561 is a review candidate; production remains NOT APPROVED.

## Coordinated release implementation steps

1. Confirmed RUN560 as the working parent while retaining RUN547 as the accepted baseline.
2. Audited the canonical Membership entitlement keys and tier values.
3. Compared browser Membership plan definitions with the server entitlement policy.
4. Consolidated numeric Free/VIP/VVIP limits into the shared policy catalogue.
5. Implemented authoritative expiry-aware membership benefit projection.
6. Added the authenticated, private no-store Membership benefits API route.
7. Added VVIP superset and monotonic quantitative tier policy runtime tests.
8. Added 130 source controls across thirteen Membership, Community and release areas.
9. Reconciled package, lockfile, release identity, source documentation and migration manifest.
10. Kept unfinished benefit effects disabled and retained the release no-go boundary.

## Source-only verification limits

The source-only verification scope is limited to source contracts, pure policy tests or repository consistency checks. They do not prove a live Supabase entitlement row, live Community feature, deployed route or production acceptance. The source-only candidate does not establish that production is ready.

## Required Node runtime

The project requires Node 24.15.0 (`engines.node: ^24.15.0`, `.nvmrc: 24.15.0`). This workspace runs Node 22.16.0 and has no installed dependencies, so a supported-runtime dependency-backed typecheck, lint and Next.js production build remain required.
