# Upgrade worklog — 0.338.216 / RUN563

Parent: RUN562 (`0.338.215`). This is a review candidate; RUN547 remains accepted.

Implemented a shared secure six-digit PIN input with concealed-by-default entry and accessible reveal controls. Replaced the PIN fields in wallet withdrawal setup/change and recovery reset. Clarified the PIN's current Pi-withdrawal-only scope and surfaced lock expiry. Preserved server-side PIN hashing, strength checks, durable attempt accounting, lockout, recovery and idempotency-bound proof logic.

The increment does not expand the authorization scope to other transaction categories. Full supported-runtime build and live acceptance remain outstanding. Production remains NOT APPROVED.

## Coordinated implementation and verification steps

1. Inspected the existing withdrawal PIN UI, API route, server verifier, proof binding and recovery flow.
2. Confirmed the canonical transaction PIN format is exactly six numeric digits.
3. Added one reusable PIN input component for consistent entry and accessibility.
4. Concealed PIN characters by default and added explicit per-field reveal controls.
5. Wired the shared input into initial PIN creation and confirmation.
6. Wired the shared input into current PIN and replacement PIN change flows.
7. Wired the shared input into recovery PIN reset and confirmation.
8. Preserved server-side strength checks, salted scrypt hashes, durable attempt counting and lockout.
9. Preserved user-bound idempotency proof issuance and the existing Pi withdrawal-only authorization scope.
10. Added a 100-control source contract and registered it in static verification and prebuild checks.

Verification scope is source-level in this environment. A full dependency-backed semantic check and production build require Node.js 24.15.0; the current local runtime is Node 22.16.0.
