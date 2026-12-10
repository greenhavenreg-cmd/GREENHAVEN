# Upgrade worklog — 0.338.215 / RUN562

- Continued from RUN561 (`0.338.214`) without promoting it or RUN562 to accepted source of truth.
- Inspected the user-provided 94-second mobile recording; confirmed the welcome sequence and device unlock screen with native numeric keyboard.
- Changed new local device PIN policy to exactly four digits; default-hidden password input now has an explicit accessible show/hide control.
- Added strict four-digit setup/confirmation, four-digit unlock gating, duplicate auto-submit prevention, and a working no-PIN Pi continuation state.
- Preserved salted per-user local PIN hashing, lockout/backoff, and Pi re-authentication boundaries; PIN remains unrelated to server financial authorization.
- Hardened onboarding progress announcements, step single-flight saving, profile field labels, optional goal selection, 12-interest cap, image admission checks, durable avatar upload retry, review summary, and shared draft persistence for early entry.
- Corrected onboarding copy that previously implied a minimum of three interests despite allowing the step to be skipped.
- Ensured date of birth is not shown in the profile preview; eligibility validation remains in place.
- Added 110 source controls and 15 device-PIN runtime invariants.
- Updated package/lock/release version to `0.338.215`; preserved migration inventory (no SQL change).
- Verification boundary: Node 22.16.0 workspace, no `node_modules`; semantic full-project typecheck, lint, Node 24.15.0 production build, live Testnet and physical-device migration acceptance remain outstanding.
- No Git push, Vercel deployment, Supabase mutation, migration application or secret change.
- RUN547 remains accepted; RUN562 is a review candidate; production remains NOT APPROVED.

## Coordinated implementation sequence

1. Inspected the supplied recording and mapped the welcome and device-unlock screens to their source components.
2. Traced the local PIN policy and confirmed it is distinct from Pi identity and server financial authorization.
3. Set the new PIN policy to exactly four digits and retained weak-pattern rejection.
4. Added default masking, explicit reveal/hide, numeric-only entry and four-character input bounds.
5. Hardened setup confirmation, unlock readiness and single-flight auto-submit behaviour.
6. Preserved the no-PIN Pi continuation path and existing failed-attempt backoff.
7. Reviewed the five-step onboarding flow and corrected optional-interest messaging and selection behaviour.
8. Added form-level single-flight saving and consolidated the profile draft builder.
9. Added image type/size admission and preserved compression plus durable avatar upload.
10. Expanded final review and corrected date-of-birth preview disclosure.

## Verification limits

The RUN562 verification is source-only verification scope plus focused runtime invariants. The modified TS/TSX files transpile with zero diagnostics, and the standalone session-security module passes `tsc --strict --noEmit`. It does not replace the required Node.js 24.15.0 dependency-backed typecheck, lint, Next.js production build, or physical-device/Testnet acceptance.
