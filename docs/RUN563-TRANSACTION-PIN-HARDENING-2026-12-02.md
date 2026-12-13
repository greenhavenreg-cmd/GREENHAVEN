# RUN563 — Transaction PIN hardening

**Package:** `gh-connect@0.338.216`  
**Parent candidate:** RUN562 (`0.338.215`)  
**Accepted source of truth:** RUN547 remains unchanged.  
**Status:** Review candidate; production NOT APPROVED.

## Scope and implementation

- Added `components/ghc/secure-pin-input.tsx`, a shared six-digit numeric input.
- PIN values are concealed by default and can be revealed/hid individually with accessible controls.
- Added numeric input mode, digit filtering, six-character cap, autocomplete policy, disabled-in-flight state, accessible labels and optional guidance.
- Rewired create, confirm, current-PIN, change-PIN and recovery-reset fields to the shared input.
- Improved the explanatory copy to distinguish the six-digit withdrawal PIN from the four-digit local device PIN and Pi wallet passphrase.
- Shows the server-provided lock expiry when available.
- Preserved the existing server-side validation, weak-PIN rejection, scrypt hashing, durable attempt counting/lockout, timing-safe comparison, recovery answer hashing and request-bound proof flow.

## Scope truth

The existing API and wallet UI explicitly state that this PIN currently protects Pi withdrawals. It does not automatically protect every transfer, purchase, marketplace or other transaction. Those transaction categories retain their existing authorization boundaries until separately audited and integrated. No broad claim of universal transaction-PIN coverage is made in this increment.

## Verification

- RUN563 source contract: 100/100 controls.
- Full `npm run verify:static` is registered and must pass in the available runtime.
- Dependency-backed semantic TypeScript, lint and Next.js production build require the project's supported Node 24.15.0 runtime and installed dependencies; they are not claimed here unless run successfully.
- Live Pi Browser/Testnet and physical-device acceptance remain outstanding.
- No database migration, Supabase mutation, Git push or Vercel deployment is part of this increment.
