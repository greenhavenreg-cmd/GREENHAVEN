# RUN663 — Experience Quality & Interaction Acceptance Upgrade

**Baseline:** `GREENHAVEN-0_338_269-RUN662-FRONTEND-SEMANTICS-ACCESSIBILITY-HARDENING-2026-12-09.zip`  
**Package:** `gh-connect@0.338.269`

## Scope delivered

This release extends the existing Playwright acceptance suite in `e2e/phase7-experience-quality.spec.ts` and adds a deterministic source-contract check.

- Public-route acceptance for Terms, Privacy, Support, and Portal Setup at 320, 360, 390, 768, 1024, and 1440 CSS-pixel widths.
- Semantic accessibility checks for duplicate IDs, accessible button/link names, programmatic form labels, image alt attributes, one primary heading, heading-level jumps, and broken in-page anchors.
- Keyboard traversal checks for visible focus, on-screen focus position, and a minimum number of reachable controls.
- Support FAQ disclosure tests using pointer, Enter, and Space interactions.
- External-link opener isolation checks (`rel=noopener`) for links opening new tabs.
- Long-document table-of-contents navigation and scroll-position checks.
- Reduced-motion and light/dark OS media-preference checks.
- Authenticated System-theme switching, gated to a dedicated QA account whose persisted theme mode is actually `system`.
- Notification dialog acceptance for accessible naming, initial focus, Tab/Shift+Tab containment, Escape dismissal, background scroll locking, and focus restoration.
- Authenticated semantic checks use only the explicitly supplied `GHC_E2E_COOKIE_A` Preview/Testnet session. Production targets are refused by the test helper; no Pi identity or wallet state is fabricated.

## Commands

```bash
npm run check:run663-experience-quality
npm run test:e2e:quality
```

The browser suite uses the repository's existing Playwright configuration and requires `GHC_E2E_BASE_URL`. Authenticated checks additionally require a dedicated QA session in `GHC_E2E_COOKIE_A`; do not use a personal or production session cookie.

## Verification performed for this archive

- RUN663 static quality contract: **19/19 passed**.
- TypeScript transpilation/syntax diagnostics for the new Playwright spec: **0**.
- Full Playwright execution: **not run**. The extracted dependency tree is incomplete (2.4 MB; Playwright package directories contain no runtime files), and the available Node runtime is 22.16.0 while the project pins 24.15.0.
- Full Next.js build, lint, full typecheck, real Pi Browser, Android device, and Preview visual acceptance: **not run**.

## Safety / deployment boundaries

No product database, migration, wallet, payout, Pi payment, account, Testnet setting, GitHub branch, or Vercel deployment was changed. This archive adds QA coverage and its release report only; it does not claim that UI defects have been visually ruled out. The authenticated browser tests must be run against a Preview deployment built from this exact archive before release acceptance.
