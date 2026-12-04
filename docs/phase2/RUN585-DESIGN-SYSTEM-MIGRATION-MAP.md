# RUN585 — Design-system consolidation and migration map

**Baseline:** RUN584 review candidate; accepted baseline remains RUN547.  
**Scope:** all six CSS files imported by `app/layout.tsx`, canonical token contract, and reusable foundation primitives.  
**Policy:** preserve GreenHaven Quiet Premium visual identity; no global restyle in this increment.

## Runtime cascade and ownership

`app/layout.tsx` imports styles in this order:

1. `app/globals.css` — Tailwind entry, light/dark theme variables, broad app-wide legacy styling and component utilities.
2. `app/gh-design-system.css` — canonical semantic token aliases and opt-in `[data-gh-foundation]` primitives.
3. `app/gh-premium-overhaul.css` — premium shell, feed, messages, discovery and marketplace surface styling.
4. `app/gh-executive-premium.css` — premium cards, navigation, ecosystem/world surfaces and executive/reference panels.
5. `app/gh-wallet-premium.css` — wallet-specific cards, ledger, steps and sheets.
6. `app/gh-success-moment.css` — success/celebration moment components (`ghm-*`).

The cascade order is part of current runtime behavior. Reordering or merging these files without visual regression coverage is unsafe.

## Measured stylesheet profile

| Stylesheet | Selector blocks | `!important` | Literal style declarations | Unique literal values |
|---|---:|---:|---:|---:|
| `globals.css` | 1,185 | 426 | 231 | 226 |
| `gh-design-system.css` | 35 | 4 | 8 | 6 |
| `gh-premium-overhaul.css` | 94 | 4 | 15 | 2 |
| `gh-executive-premium.css` | 50 | 4 | 7 | 13 |
| `gh-wallet-premium.css` | 53 | 18 | 28 | 19 |
| `gh-success-moment.css` | 128 | 2 | 51 | 2 |

The graph audit also identifies 19 cross-stylesheet duplicate selector groups (selector strings present in more than one stylesheet). These are review candidates, not automatically redundant rules. Counts are lexical estimates, not a CSS AST or visual severity score. A literal can be a gradient, intentional status color, illustration or chart. `!important` is a review signal, not an automatic deletion target.

## Canonical token authority

- `lib/design-system/tokens.ts` is the typed application token API.
- `app/gh-design-system.css` maps semantic tokens to existing theme variables from `globals.css`.
- Existing theme variables (`--background`, `--foreground`, `--card`, `--muted`, `--primary`, `--border`, `--ring`, state colors) remain the underlying light/dark palette authority during migration.
- RUN585 adds semantic aliases for muted surface, input, on-accent, overlay and focus; typography weights/line heights; and shared stacking layers. Existing color choices are preserved.
- `components/ghc/design-system/primitives.tsx` owns layout/presentation primitives; it does not own data, authorization, routing or transaction state.

## Legacy-to-foundation migration map

| Legacy surface family | Current stylesheet owner | Foundation destination | Migration priority |
|---|---|---|---|
| Global theme, Tailwind and generic utilities | `globals.css` | semantic color/type/space/radius tokens | P0: inventory token aliases before touching broad selectors |
| Premium shell, feed, messaging and discovery | `gh-premium-overhaul.css` | `FoundationPage`, `FoundationPageHeader`, `FoundationSectionHeading`, `FoundationCard`, `FoundationListRow` | P1: Home/Feed and shell reconstruction |
| Executive cards, ecosystem and world panels | `gh-executive-premium.css` | `FoundationSurface`, `FoundationCard`, `FoundationMetric`, shared page/list primitives | P2: ecosystem screens |
| Wallet cards, ledger, stepper and sheets | `gh-wallet-premium.css` | semantic surface/elevation/border/type/layer tokens; domain-specific wallet compositions retained | P2: wallet after financial UX regression suite |
| Success and celebration moments | `gh-success-moment.css` | shared motion, status, elevation and action tokens; preserve bespoke celebration composition | P3: migrate after motion/accessibility review |
| New/reconstructed surfaces | `gh-design-system.css` | `[data-gh-foundation]` opt-in primitives | Active canonical target |

## Consolidation sequence

1. **Token normalization:** map repeated literal values to existing theme tokens; preserve distinct semantic states and intentional product accents.
2. **Primitive adoption:** use the foundation primitives for new page frames, headers, cards, list rows, dividers, skeletons and explicit state panels.
3. **Surface-by-surface migration:** migrate one page family at a time; retain legacy classes until replacement parity is verified.
4. **Cascade cleanup:** remove obsolete selectors only after usage search, route coverage and screenshot comparison prove no consumer remains.
5. **Global stylesheet reduction:** only after all active surface families have migrated and dark/light visual baselines exist.

## Non-negotiable acceptance checks

- Light and dark themes preserve contrast and semantic state meaning.
- Keyboard focus, 44px minimum target sizing, forced-colors and reduced-motion behavior remain intact.
- Feed/media cards, wallet values, marketplace prices, success moments and messaging bubbles retain their domain-specific hierarchy.
- No status, payment or reward state is communicated by color alone.
- Responsive layout is verified at narrow mobile, standard mobile, tablet and desktop widths.
- No legacy selector is deleted solely because a similarly named foundation class exists.

## Current decision

RUN585 expands the token contract and supplies a measured migration map. It does **not** claim that all 1,495 legacy selector blocks have been migrated. The large global stylesheet and two premium layers remain active and require a page-by-page visual regression programme. Phase 2 should build Home/Feed on the canonical foundation rather than layering another independent styling system on top.
