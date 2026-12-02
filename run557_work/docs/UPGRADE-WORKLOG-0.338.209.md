# Upgrade worklog — 0.338.209 / RUN556

- Parent candidate: RUN555 (`0.338.208`).
- Focus: Profile → Communities membership projection and Dashboard modal lifecycle.
- Community section now normalizes source rows, memoizes membership projection, deduplicates by Community ID, supports a bounded 50-item profile list with six-item preview/expand, and differentiates loading, missing identity and confirmed-empty states.
- Existing membership adapter remains authoritative; no localStorage membership, synthetic join, or Community-to-Chat enrollment was added.
- Dashboard now has labelled modal semantics, initial focus, Tab containment, Escape close, scroll lock and focus/scroll restoration.
- Added `check-run556-profile-community-deep-hardening.mjs` and registered it in `verify:static` and `prebuild:checks`.
- Focused source-contract checks: 20/20.
- Full production build/typecheck/lint and live acceptance remain pending supported Node 24.15.0 and external Testnet/device verification.
- RUN547 remains accepted; RUN556 is review-only; production NOT APPROVED.

## Coordinated implementation steps

1. Reopened and integrity-checked the RUN555 source archive before editing.
2. Inspected the profile shell, tab routing, profile timeline and owner Community membership projection.
3. Traced Community membership through the existing adapter and retained its canonical authority.
4. Added typed normalization and malformed-row rejection for the profile membership projection.
5. Added memoized, deduplicated, bounded membership rendering with a compact preview.
6. Added expand/collapse controls without changing the Home Community preview limit.
7. Distinguished loading, missing identity and confirmed-empty states in the profile Community surface.
8. Hardened Dashboard modal semantics, focus entry, keyboard containment and Escape handling.
9. Added body scroll restoration and focus return when the Dashboard closes.
10. Registered the RUN556 contract in static verification and prebuild checks, and synchronized release documentation and migration inventory.

Verification is limited to **source-only verification scope** and deterministic static contracts in this workspace. It does not establish a supported-runtime Next.js build, browser accessibility certification, live Testnet behavior, or production readiness.
