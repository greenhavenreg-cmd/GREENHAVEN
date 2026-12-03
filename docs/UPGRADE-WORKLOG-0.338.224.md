# Upgrade worklog — 0.338.224 RUN571

1. Re-opened the exact RUN570 candidate archive and inspected the user-supplied mobile screenshot before changing the device PIN surface.
2. Traced the screenshot to `components/ghc/session-lock-screen.tsx` and confirmed the existing local four-digit PIN policy and unlock lifecycle.
3. Reduced the device-lock layout width, vertical spacing, logo lockup and PIN input height for mobile proportions.
4. Replaced the long explanatory paragraphs with concise, task-oriented copy while preserving the distinction between device access and Pi payment authorization.
5. Moved the device PIN visibility toggle into the input's trailing action area as an icon-only eye/eye-off control with accessible label, pressed state and control association.
6. Preserved concealed-by-default entry, numeric filtering, exact four-digit validation, setup confirmation, auto-submit, single-flight submission, lockout and Pi re-authentication behavior.
7. Refined `components/ghc/secure-pin-input.tsx` so six-digit transaction/withdrawal PINs use a compact consistent field and icon-only inline reveal action; caller-provided hints remain supported and duplicate generic helper copy was removed.
8. Added `scripts/check-run571-pin-entry-ux.mjs` and registered it in both `verify:static` and `prebuild:checks`; updated the prior RUN539 source assertion to validate the revised inline reveal UX rather than the removed helper sentence.
9. Updated current-candidate documentation, README, source-of-truth records, project truth, index, verified manifest, package/lockfile and app release metadata to `0.338.224`, while preserving RUN547 as the accepted baseline.
10. Ran the focused RUN571 source contract, RUN562 device-PIN runtime test, RUN563 transaction-PIN hardening contract, and the complete static verification chain; corrected two stale regression assertions exposed by the changed copy and release metadata.

## Verification
- RUN571 focused PIN entry UX contract: 12/12.
- RUN562 device PIN runtime test: 15 invariants passed.
- RUN563 transaction PIN source contract: 100/100.
- Run #300 release integrity: 22/22.
- Full `npm run verify:static`: not completed; the 300-second execution window expired after thousands of checks. The captured log showed the legacy RUN539, RUN300, RUN301 and documentation-hygiene assertions passing after their updates, but the complete chain did not reach its final summary.
- Full Node 24.15.0 semantic typecheck, lint and Next.js build remain unverified in this workspace; project runtime requires Node 24.15.0 and this workspace runs Node 22.16.0 without installed dependencies. Browser/physical-device acceptance also remains pending.

This is source-only verification scope. No Supabase migration or data mutation, Pi payment, secret change, GitHub push, Vercel deployment or production approval was performed. RUN547 remains the accepted user-designated source of truth; RUN571 is a review candidate only; production remains **NOT APPROVED**.
