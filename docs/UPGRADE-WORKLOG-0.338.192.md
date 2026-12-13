# RUN539 upgrade worklog — 0.338.192

Date: 1 December 2026

## Scope

Remove the duplicate custom keypad from the device PIN setup/unlock experience and make the operating system keyboard the only text-entry keyboard.

## Changes

- Removed the in-app 0–9/delete keypad from `components/ghc/session-lock-screen.tsx`.
- Replaced the previously screen-reader-only PIN input with a visible, masked password input.
- Configured `inputMode="numeric"`, digit-only sanitization, bounded PIN length, disabled autocomplete, and a native Done/Enter action.
- Kept the existing PIN setup confirmation, `configurePin`, `unlockWithPin`, Pi re-authentication fallback, and server-side PIN verification/lockout flow unchanged.
- Made the lock surface vertically scrollable so the input and submit action remain reachable when the mobile OS keyboard reduces the visible viewport.
- Added a focused RUN539 regression contract and registered it in `verify:static`.

## Preserved

No changes to Pi authentication authority, PIN hashing/verification, session lock policy, withdrawal PINs, wallet authorization, GHC ledger, database schema, or migrations.

## Verification

Source-level RUN539 contract: pending execution. Full static suite and dependency-backed build are pending. Physical Android/Pi Browser testing is required to confirm keyboard presentation, viewport resizing, and focus behaviour on target devices.

Node.js 24.15.0 is the required supported build runtime. No remote deployment, Git push, Supabase mutation, or migration application was performed.

RUN539 is a review candidate derived from the available RUN537 archive; it does not replace the user's designated source of truth unless accepted.

## Coordinated implementation steps

1. Established the available RUN537 archive as the working input for this candidate, without promoting it to accepted source truth.
2. Located the device PIN setup and unlock surface in `components/ghc/session-lock-screen.tsx`.
3. Confirmed the duplicate keypad was rendered alongside a screen-reader-only password input.
4. Removed the custom digit buttons and delete control.
5. Promoted the existing controlled PIN input to a visible, labeled password field.
6. Configured the field to request the native numeric keyboard and disable browser autocomplete.
7. Kept digit-only normalization and the existing minimum/maximum PIN bounds.
8. Preserved setup confirmation, explicit submit and hardware Enter-key submission.
9. Preserved `configurePin`, `unlockWithPin`, Pi re-authentication fallback and existing session-lock policy.
10. Allowed the lock screen to scroll when the native keyboard reduces the available viewport.
11. Added and registered the RUN539 focused regression contract.
12. Synchronized package, lockfile, release identity, README, current project truth, source-of-truth, build context and verified manifest metadata.
13. Ran the focused contract and the complete static verification suite; corrected the release worklog contract after the first run identified missing numbered implementation steps.
