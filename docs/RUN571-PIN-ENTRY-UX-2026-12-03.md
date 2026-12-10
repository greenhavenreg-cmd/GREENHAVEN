# RUN571 — Device and transaction PIN entry UX refinement (2026-12-03)

## User-observed issue
The mobile device-unlock screen presented an oversized PIN field, an oversized/visually dominant brand lockup, lengthy explanatory copy, and a separate text-labelled Show PIN action below the field. The transaction/withdrawal PIN component also repeated explanatory helper copy and needed a more cohesive input treatment.

## Changes
- Reduced the device-lock layout width, vertical spacing, brand lockup and PIN field height.
- Replaced long device-lock descriptions with concise action-oriented copy while retaining the distinction that this PIN protects device access only and does not authorize Pi payments.
- Moved the device PIN visibility toggle into the input's trailing action area. It is an eye/eye-off icon only, with an accessible label, pressed state and control association.
- Preserved password masking by default, numeric input filtering, exact four-digit validation, setup confirmation, auto-submit behavior, single-flight submission, lockout and Pi re-authentication behavior.
- Refined the shared six-digit transaction/withdrawal PIN input with a compact field, consistent label treatment and an icon-only inline reveal action.
- Removed redundant generic helper copy from the transaction PIN field; caller-supplied hints remain supported.
- No PIN policy, storage, hashing, server verification, rate limiting, proof issuance, payment authorization, or recovery behavior was changed.

## Verification
- RUN571 focused source-contract checker: 12/12.
- Existing RUN562 device PIN runtime test and RUN563 transaction PIN hardening checker are retained and run separately.
- Full static suite and supported Node 24.15.0 Next.js build/typecheck/lint require the supported runtime and dependency installation; do not infer those results from the focused checks.

RUN571 is a review candidate derived from RUN570. RUN547 remains the accepted user-designated source of truth until the user explicitly accepts a newer archive. No Supabase, Pi provider, GitHub or Vercel state was changed. Production remains **NOT APPROVED**.
