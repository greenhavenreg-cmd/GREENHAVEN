# RUN538 upgrade worklog — 0.338.191

Date: 30 November 2026

## Scope

Dedicated Messaging and Discovery visual refinement plus an implementation-gap audit of their relevant UI/domain paths. Derived from RUN537 (0.338.190); review candidate only.

## Changes

- Messaging inbox: condensed the relationship action centre into a compact single-row status/action control. Its explanatory detail is explicitly expandable, so it no longer consumes a large permanent block above the inbox.
- Messaging filters: changed the six inbox filters to a compact, horizontally scrollable control strip, preserving tab semantics, keyboard navigation, counts, and existing filter state. Search, unread, request, archive, and conversation actions retain their existing domain/API paths.
- Discovery: compacted the search/filter/presence header; presence is now represented by a small status indicator with an accessible label instead of a long text pill.
- Discovery: collapsed the introductory guidance by default, compacted the outcome summary and category chips, and preserved keyboard-operable category tabs, filter state, and server-confirmed presence semantics.
- Discovery domain audit: removed the legacy fallback that represented any person with three interests as a community. That adapter now returns no community entities; entity-backed `searchDiscoveryObjects` remains the supported community source. This prevents misleading person-as-community results.
- Added RUN538 focused regression checks and registered them in `verify:static`.

## Audited seams / not falsely marked complete

- Introductions remain a contract-only capability with no send/list persistence workflow. No UI claims this is available and no fake send was added.
- Discovery community/event/activity/service data is sourced through the current in-session community registry and marketplace listing adapter; this pass did not invent a durable backend or claim cross-device persistence where none is proven.
- Avatar fallbacks still depend on the shared placeholder asset in legacy conversation records. This needs a coordinated shared avatar-fallback component and design review rather than a local path substitution that could break image consumers.
- Full device testing and dependency-backed Next.js build/typecheck remain unavailable in this workspace because `node_modules` is absent and the pinned runtime is Node 24.15.x.

## Preserved

No auth, membership, messaging authorization, privacy, read receipts, message delivery, search API, wallet, GHC ledger, payouts, database schema, or migration behavior was changed. No Git push, Vercel deployment, Supabase mutation, or migration application was performed.

## Coordinated implementation steps

1. Reviewed the inbox and discovery component trees and their domain adapters.
2. Identified oversized permanent guidance and relationship-summary blocks in both sections.
3. Converted the Messaging relationship action centre to a compact, expandable summary.
4. Reworked inbox filter controls into a horizontally scrollable compact strip.
5. Preserved keyboard navigation and tab selection semantics for inbox filters.
6. Reduced Discovery header control width and changed presence status to an accessible compact indicator.
7. Made Discovery guidance collapsible and compacted its outcome and category controls.
8. Removed the legacy people-to-community placeholder mapping from the legacy discovery domain.
9. Added a focused RUN538 source regression contract and registered it in static verification.
10. Updated package, lockfile, release identity and project documentation to 0.338.191.

## Verification limits

This is source-only verification scope in the current workspace. The dependency-backed Next.js build, complete TypeScript typecheck and browser/device interaction tests have not been run because `node_modules` is absent. The project requires Node.js 24.15.0; the available shell runtime is Node.js 22.16.0. The complete static suite is being run independently and any failures are recorded rather than waived.
