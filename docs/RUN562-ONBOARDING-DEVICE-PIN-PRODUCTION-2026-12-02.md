# RUN562 — Onboarding and four-digit device PIN production hardening

**Package:** `gh-connect@0.338.215`  
**Parent candidate:** RUN561 (`0.338.214`)  
**Accepted source of truth:** RUN547 (`0.338.200`) remains unchanged.  
**Status:** Review candidate; production NOT APPROVED.

## Source evidence and scope

The supplied 94-second mobile recording shows the welcome flow followed by the “Unlock this device” screen with a native numeric keyboard. The implementation audit found that the device PIN policy allowed 4–8 digits, the UI described a range, and the input was concealed but had no explicit reveal control. The onboarding flow also had inconsistent optionality around interests, no explicit 12-item cap, a non-deselectable final connection goal, upload admission gaps, and a “Skip for now” path that could complete onboarding without persisting edits currently held in the form.

RUN562 addresses those findings while preserving Pi as the identity authority and keeping the device PIN strictly local. The PIN is not MFA, a server credential, or financial authorization. The existing per-user salted hash and failed-attempt backoff remain in place.

## Device PIN changes

1. New device PINs must be exactly four digits (`PIN_MIN_LEN`, `PIN_MAX_LEN`, and `PIN_LENGTH` are all four).
2. The field is `type=password` by default; the member can explicitly reveal or hide the current input.
3. Numeric keyboard hints, digit-only sanitization and a hard four-character maximum remain enforced.
4. Setup requires a four-digit entry followed by an exact confirmation match.
5. Unlock auto-submits exactly once when four digits are entered; a value guard prevents repeated submits during React state transitions.
6. The primary action remains disabled until the required four digits are present.
7. A no-PIN recovery state does not incorrectly require four digits before the “Continue with Pi” action can be used.
8. Error and busy states clear/restrict input appropriately; the PIN visibility control is accessible by keyboard and screen reader.
9. PIN setup continues to store a salted hash, not plaintext, under the stable authenticated GH user ID.
10. PIN failure backoff and forced Pi re-authentication remain intact. The PIN remains device-unlock UX only and does not authorize GHC or Pi financial actions.

**Compatibility note:** older devices may have PIN records created under the former 4–8 digit policy. The new input intentionally accepts exactly four digits. A legacy longer PIN may require Pi re-authentication and device-PIN reconfiguration; do not interpret this as a server-session or wallet credential reset. Test this migration path on a device with a legacy record before broad rollout.

## Onboarding flow changes

### Welcome and navigation
- Four ecosystem introduction pages remain available, with early entry preserved.
- The five-step flow now announces both step number and step name to assistive technology.
- Duplicate navigation requests are guarded while a step is saving.
- Skip/early entry persists the current form draft before asking the server to confirm onboarding completion.
- Completion remains dependent on the server-confirmed `completeOnboarding()` result.

### Profile details
- Form labels are explicitly associated with their inputs.
- The “Prefer not to say” gender option is available and retained when an existing profile contains it.
- Birth date remains optional and is explained as an eligibility input; it is not included in the profile preview.
- Structured location remains locality-scoped; optional profile fields remain optional.
- Name, birth-date and structured-location validation remains bounded and feature-specific age eligibility is not weakened.

### Connection goals
- Friendship, dating, networking, business, collaboration, communities and mentorship remain selectable.
- Multi-select can now be cleared completely; users are not forced to retain a goal after selecting one.
- Selected states are exposed through `aria-pressed`.

### Interests
- The screen now accurately describes interests as optional and permits up to twelve selections.
- The selection count is visible; attempts beyond the cap receive an actionable message.
- Selection state is accessible through `aria-pressed` and the selected list is persisted even when empty.

### Photos
- Admission checks enforce image MIME type and a 10 MB source-file ceiling before compression.
- The picker accepts JPEG, PNG and WebP; the existing compression and durable avatar upload path remains in use.
- The picker is reset after success/failure so the same file can be selected again.
- Six-photo cap, primary-photo marker, remove control and upload-in-progress guard remain intact.

### Review and persistence
- The final review shows the profile preview and a summary of goals, interests, photos and bio state.
- Birth date/derived age is not displayed in the preview.
- A single profile-patch builder is reused for review completion and early entry, reducing drift between the two paths.
- Failed profile persistence prevents onboarding completion and gives a retryable error.

## Verification

The RUN562 focused source contract contains ten controls in each of eleven areas (110 total). The runtime test exercises exact-four-digit setup, weak-PIN rejection, salted-hash storage, successful unlock and failed-attempt tracking. TypeScript transpilation diagnostics are zero for the modified TS/TSX files, and `lib/session-security.ts` passes an isolated strict TypeScript check with the repository-compatible TS-extension setting.

This increment does not claim a supported-runtime semantic project typecheck, lint, Next.js production build, physical-device PIN migration acceptance, or live Pi/Testnet acceptance. The workspace runtime is Node 22.16.0 and the project requires Node 24.15.0; dependencies are not installed in this workspace. No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change was performed.

RUN547 remains the accepted source of truth. RUN562 is a review candidate only; production remains NOT APPROVED.
