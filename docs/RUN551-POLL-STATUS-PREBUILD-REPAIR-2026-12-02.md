# RUN551 — Community poll status prebuild repair

**Package:** `gh-connect@0.338.204`  
**Parent candidate:** RUN550 (`0.338.203`)  
**Status:** review candidate; production remains NOT APPROVED.

## Finding

The Vercel prebuild failure at check 74/515 was a stale source-contract assertion in `scripts/check-phase3-community-poll-accessibility.mjs`. The PollCard implementation already normalizes `poll.status` by trimming and lowercasing strings, accepts only `active`, `closed`, `draft`, or `archived`, maps every unknown/malformed value to `unavailable`, and gates voting on the normalized active state plus a callable vote handler. The checker instead searched for an obsolete `const status = typeof poll.status` implementation shape.

## Change

- Updated the check to assert the actual normalization, allowlist/fail-closed fallback, voting gate, and non-active status rendering contract.
- Kept the production PollCard implementation unchanged; no runtime behavior or database authority was altered.
- Synchronized `package.json` and `package-lock.json` to `0.338.204`.

## Verification

- `node scripts/check-phase3-community-poll-accessibility.mjs`: **10/10 passed**.
- Full 515-check Vercel prebuild and supported Node 24 production build have not yet been run for this candidate.
- No Supabase operation, migration application, Git push, or Vercel deployment is claimed.

Production remains **NOT APPROVED** pending the supported-runtime deployment build and live Testnet/device acceptance.
