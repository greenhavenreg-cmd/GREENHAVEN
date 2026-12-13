# RUN624 — Feed and post-detail action parity

Date: 4 December 2026  
Parent source: RUN623 — `GREENHAVEN-0_338_236-RUN623-MEDIA-SEND-RECONCILIATION-AND-RETRY-2026-12-04.zip`  
Scope: source-gate social-platform completion; no production operations.

## Problem addressed

Feed cards already exposed canonical like, save, comment, share and report actions. The full Post Detail sheet exposed only comment and share, so opening the same post changed the available interaction set. Reporting from the detail view also needed to preserve the optional report details accepted by the shared report domain.

## Changes

- Added Like and Save controls to the Post Detail footer.
- Like state is supplied from the canonical `likedPosts` state; the action invokes the same `handleLike` path used by Feed cards.
- Save state is supplied from canonical account-scoped bookmark state; the action invokes the same `handleSave` path used by Feed cards.
- Retained shared Comment and Share handlers.
- Added the shared `ReportChooser` to Post Detail and routed submissions through `reportContent("post", ...)`, preserving the reason and optional details instead of dropping the details field.
- Raised the shared report chooser's compact and standard triggers to a 44px minimum height with visible keyboard focus.
- Registered the RUN624 source-contract checker in `prebuild:checks` and `verify:static`.

## Verification

- RUN624 Post Detail Action Parity: 11/11.
- RUN623 media send/retry: 11/11.
- RUN622 social reliability/accessibility: 12/12.
- RUN621 message reader position: 9/9.
- RUN620 Community/Profile UX: 13/13.
- Combined selected checks: 56/56.
- TypeScript 5.8.3 `transpileModule` syntax pass: 0 syntax diagnostics in the three changed TSX files.
- `package.json` JSON parsing and ZIP integrity are checked during bundle creation.

These are focused source-contract and syntax checks, not full typechecking, full prebuild, browser/device acceptance, or runtime integration tests.

## Boundaries and remaining work

- Like/save/report actions reuse existing application handlers and server/domain paths; this change does not create new persistence or mutation APIs.
- The Detail view's counts are still based on the currently hydrated `Post` snapshot; live count reconciliation while the sheet remains open is not newly introduced here.
- The Feed and Post Detail action parity slice does not complete all Feed editing, archive/delete, reaction roster, post-detail media, or deep-link lifecycle cases.
- Durable cross-restart message/attachment recovery remains unimplemented; RUN623 retry metadata remains in-memory only.
- Group administration and Community moderation workspace completion remain outstanding.
- Android/Pi Browser performance measurements and full WCAG 2.2 AA acceptance remain outstanding; no device metrics or compliance certification are claimed.

## Release status

Source-gate only. Production remains **NOT APPROVED** until the operator Testnet receipt, migration application and verification, and supported Node 24 runtime build are complete. No database migration was applied, no GitHub push or Vercel deployment was performed, and no Mainnet operation occurred in this run.
