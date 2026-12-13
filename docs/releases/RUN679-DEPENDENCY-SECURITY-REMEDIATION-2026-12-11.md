# RUN679 — Dependency security remediation (11 December 2026)

## Triggering evidence

GitHub Actions run 48874591203 audited the committed lockfile on Node.js 24.15.0 and reported 23 vulnerable package findings: 2 critical, 14 high, 6 moderate and 1 low. The complete initial npm audit report is retained as workflow artifact 16568732017.

The highest-risk findings included Next.js 15.5.26 (critical remote-code-execution advisory) and cross-spawn 7.0.6 (critical Windows command-injection advisory). The report also identified vulnerable transitive dependencies in the old official Pi backend SDK chain: stellar-sdk 10.4.1, nested Axios 0.25.0 and TOML 2.3.6. The Pi backend package itself is official pi-backend 0.1.3.

## Remediation

- Upgrade Next.js and its matching ESLint integration to 15.5.29.
- Upgrade the affected SimpleWebAuthn server package to 13.3.3. The browser package remains at its published 13.2.2 release because 13.3.3 is not published for that package.
- Upgrade Zod to patched 4.6.7; only two application route files directly import Zod and both use the common object/string/safeParse API. Typecheck and build remain required to validate the major upgrade.
- Upgrade Axios to 1.22.0 and constrain the old Stellar SDK's nested Axios to the same patched root version.
- Override the legacy Stellar SDK TOML parser to patched 5.0.1.
- Pin patched DOMPurify and PostCSS releases, and update all semver-compatible transitive packages from the registry.
- Preserve official pi-backend 0.1.3 and stellar-sdk 10.4.1 package APIs; do not force a Stellar SDK major replacement or modify payment code.
- Keep npm audit's zero-vulnerability enforcement unchanged.

## Additional CI defect

The same GitHub CI run failed RUN585 because its architecture checker expected exactly six CSS files, while the current project contains ten after the later design-system additions. The source inventory generator already profiles every discovered stylesheet. The assertion now checks that the report's CSS count matches its full stylesheet inventory and is at least the established baseline.

## Acceptance

A clean Node.js 24.15.0 install, full npm audit, Pi SDK CJS/ESM export and constructor smoke test, TOML/Axios/Zod compatibility checks, complete static suite, typecheck, lint and production build must pass. A successful dependency lock update alone is not release acceptance.

## Safety boundary

This remediation does not weaken the dependency security gate, authentication, Pi identity/session enforcement, wallet/payment/payout authorization, database RLS or migration controls. No Supabase migration is applied and no Mainnet deployment is promoted by this change.
