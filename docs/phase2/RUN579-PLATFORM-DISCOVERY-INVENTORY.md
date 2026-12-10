# RUN579 — Platform Discovery Inventory

**Baseline:** RUN578 archive, based on RUN576 source.
**Purpose:** source-tree inventory for Phase 1 reconstruction planning. Counts do not imply runtime reachability, production availability, or feature completeness.

## 1. App Router source inventory

- App source files: **317**
- Page files: **12**
- Layout files: **1**
- Route handlers: **292**

### Page files
- `app/admin/a2u-qualification/page.tsx`
- `app/admin/treasury/page.tsx`
- `app/field/admin/evidence/page.tsx`
- `app/field/page.tsx`
- `app/field/studio/page.tsx`
- `app/page.tsx`
- `app/portal-setup/page.tsx`
- `app/privacy/page.tsx`
- `app/r/[slug]/page.tsx`
- `app/signin/callback/page.tsx`
- `app/support/page.tsx`
- `app/terms/page.tsx`

### Layout files
- `app/layout.tsx`

## 2. API route distribution

| API domain group | Route handlers |
|---|---:|

## 3. Ecosystem service registry status

| Registry status | Entries detected |
|---|---:|
| ACTIVE | 16 |
| BETA | 0 |
| COMING_SOON | 27 |
| UNAVAILABLE | 0 |

The service registry is metadata, not proof that a destination is fully implemented. Keep ACTIVE/BETA/COMING_SOON/UNAVAILABLE semantics truthful.

## 4. CSS source inventory

- CSS files: **6**
- `app/gh-design-system.css`
- `app/gh-executive-premium.css`
- `app/gh-premium-overhaul.css`
- `app/gh-success-moment.css`
- `app/gh-wallet-premium.css`
- `app/globals.css`

## 5. Required next traceability work

- Resolve mounted destinations from the app shell and navigation state transitions.
- Trace each destination to its page/component owner and lazy-loading boundary.
- Trace each screen to hooks, domain services, API handlers, RPCs, tables, storage, realtime and background work.
- Record authn/authz rules, data classification, owner scope and public/private visibility.
- Distinguish live/released, beta, planned, disabled and internal/admin surfaces.
- Add visual, keyboard, screen-reader, responsive and performance acceptance evidence per screen.

## 6. Limitations

This report is generated from file paths and a conservative service-registry source scan. It does not claim all listed pages are mounted, all APIs are called, or all services are production-ready.
