# CURRENT BUILD CONTEXT — 0.338.224 RUN571 (2026-12-03)

**Current source version:** `0.338.224` (RUN571 review candidate; accepted archive remains RUN547). **Current review candidate:** `gh-connect@0.338.224` (RUN571), derived from RUN570 (`0.338.223`). RUN547 (`0.338.200`) remains the user's accepted source archive. RUN557 (`0.338.210`) profile/Community hardening remains part of the historical release lineage. Historical migration/programme closeout references RUN447 and RUN443 remain preserved and do not override this baseline. The harmonized programme remains `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md` (RUN385 historical increment).

## RUN571 Device and transaction PIN entry UX refinement

RUN571 responds to the supplied mobile screenshot: the device-unlock screen now has a compact layout, shorter copy, a reduced brand lockup and a shorter input field. The show/hide control is an icon-only eye action inside the input. The shared six-digit transaction/withdrawal PIN component receives the same compact field treatment and inline icon-only reveal control. Concealed-by-default behavior, numeric-only filtering, four-/six-digit policies, device lockout, server-side transaction PIN hashing/verification, recovery and proof boundaries are unchanged. RUN547 remains accepted; RUN571 is review-only; production NOT APPROVED. See `docs/RUN571-PIN-ENTRY-UX-2026-12-03.md`.

## RUN570 Pi payout ambiguous-recovery safety repair

RUN570 corrects the unsafe RUN520 assumption that a missing database `provider_payment_id` proves Pi never created a payment. The execute worker calls Pi `createPayment` before persisting its returned ID; a successful provider create followed by a failed/lost database bind can leave a real Pi payment unrecorded. Stale auto-release now applies only to never-started, reserved, zero-attempt requests with no provider evidence, no execution start or lease, and no active shared A2U lane. Stale attempted requests without a bound provider ID are surfaced for operator/provider reconciliation and are never auto-refunded from database absence alone. The worker retries the same idempotent bind once after a lost response. RUN520 remains withheld from Testnet pending review of the corrected migration; no payout rows or balances were changed. RUN547 remains accepted; RUN570 is review-only; production NOT APPROVED. See `docs/RUN570-PI-PAYOUT-AMBIGUOUS-RECOVERY-REPAIR-2026-12-03.md`.

## RUN569 Deno Edge Function / Next.js TypeScript boundary repair

RUN569 separates the Deno notification worker from the Next.js TypeScript project. Its existing Deno import map pins `npm:web-push@4.0.0`; root `tsconfig.json` excludes only that Deno worker directory. Strict TypeScript settings and worker runtime behavior are unchanged.

RUN568's Web Crypto `BufferSource` correction remains in the parent candidate; its owned-ArrayBuffer helper preserves the existing AES-GCM envelope contract.
