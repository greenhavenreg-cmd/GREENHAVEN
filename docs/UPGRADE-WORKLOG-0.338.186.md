# RUN533 worklog — 2026-11-29

1. Reviewed the user-provided welcome screenshot and 28.9-second registration recording frame by frame. The recording showed the final profile-review action remaining in `Starting…`, followed by an account-created moment and a return to the same review gate.
2. Traced the final action through `Onboarding`, `GHCContext.completeOnboarding`, `/api/auth/onboarding-complete`, the identity domain mutation and the Pi auth lifecycle gate.
3. Fixed the server-authority bug: a durable server confirmation now completes onboarding even if the optional in-memory domain service is not yet bound. Domain event publication is best-effort after server confirmation.
4. Added a 15-second request abort timeout so network stalls return a retryable state rather than leaving the final action pending indefinitely.
5. Added a server-confirmed onboarding-complete lifecycle transition so the app shell switches from `required` to `complete` immediately, without requiring a second sign-in.
6. Sequenced the daily GHC claim affordance behind the daily welcome modal. The claim FAB, hint and sheet remain hidden while the daily welcome is visible and become accessible after dismissal. Reward eligibility and server-side claim authority are unchanged.
7. Reworked the unauthenticated welcome screen to remove the oversized stacked logo, repeated promotional copy and full-width gold button. The official horizontal lockup remains unchanged; sign-in is now a compact fingerprint-style sensor control that invokes the same authentication handlers.
8. Added `scripts/check-run533-registration-welcome-recovery.mjs` and registered it in `verify:static`.
9. Preserved the prior RUN447 community-role and RUN443 migration-closeout history without treating it as new live database evidence.
10. Preserved the coordinated RUN385 programme record and its explicit operator-verification requirements.
11. Updated package, lockfile, in-app release identity and current project truth to `0.338.186`.
12. Recorded that this is source-only verification scope; supported-runtime build and live device/Testnet checks remain outstanding.

## Verification and limitations

RUN533 focused source contract: 12/12. Dependency-backed TypeScript, lint and full Next.js production build were not run in this environment; Node 24.15.0 is required. Browser/Pi Browser acceptance and live Testnet registration verification remain required. No database migration, Supabase mutation, Git push or Vercel deployment was performed. Production remains **NOT APPROVED**.
