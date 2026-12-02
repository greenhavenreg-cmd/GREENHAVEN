# RUN550 — Composer and Community hardening

**Package:** `gh-connect@0.338.203`  
**Parent candidate:** RUN549 (`0.338.202`)  
**Status:** review candidate; production remains NOT APPROVED.

## Deployment blocker repair

The reported Pass 40 failure was a documentation drift: `lib/navigation/destinations.ts` already held the canonical six bottom-navigation IDs, but the current `docs/PROJECT_TRUTH.md` did not contain the exact six-destination statement required by the prebuild contract. The navigation implementation was not changed. The project-truth document now records Home · Discover · Messages · Communities · Cart · Profile, with Matches as a secondary/deep-link tab and Wallet as an overlay.

## Composer audit and changes

- Removed the second, legacy focus trap and independent body-overflow lock. `useDialogA11y` already provides stacked-dialog focus management and reference-counted scroll locking; the duplicate lifecycle could compete for Tab handling and restore page scrolling out of order.
- Normalised community destination IDs, bounded names, and deduplicated community targets.
- Added a fail-closed publish guard when a draft's selected community is no longer in the active community options.
- Disabled photo/video/document controls while uploads or publishing are active, and prevented duplicate video/document attachments through the toolbar.
- Added explicit accessible names to media controls and polite character-count announcements.
- Pasted images now respect remaining attachment capacity and report the limit rather than silently dropping every pasted file.
- Existing durable-media checks, account-scoped drafts, upload cancellation, idempotent publish request IDs, and server-side community membership validation remain in place.

## Community feature audit and changes

- Poll options are trimmed, deduplicated, length-bounded and capped at 20 before rendering.
- Unknown poll statuses fail closed as unavailable rather than being treated as active.
- Event RSVP UI now follows refreshed server-provided RSVP state, catches rejected RSVP operations, reports failed saves, and exposes its selected state to assistive technology.
- Event meeting links retain safe URL validation and use `noopener noreferrer nofollow` for external navigation.
- Resource removal controls have a 44px touch target and a resource-specific accessible name.
- Community guideline category and priority rendering now use safe fallbacks for malformed values.

## Verification

A focused RUN550 contract was added to the Vercel prebuild sequence. It covers the composer lifecycle, community target integrity, attachment limits, accessibility, durable-media publish guards, poll normalization/status, event RSVP reconciliation/failure handling, resource touch targets and guideline fallbacks. The Pass 40 navigation contract is repaired without weakening its assertion.

This workspace does not have the required Node 24 runtime/dependency installation for a full Next.js production build. No full supported-runtime typecheck/build, browser/device run, Supabase operation, migration application, Git push or Vercel deployment is claimed. Production remains **NOT APPROVED** pending the supported Vercel build and live Testnet/device acceptance.
