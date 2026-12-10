# RUN580 — Runtime Screen and Destination Trace

**Baseline:** RUN579 source tree (`gh-connect@0.338.224`).
**Method:** conservative source inspection of the mounted `components/ghc/app.tsx` shell and canonical destination/service registries.
**Interpretation:** this is a mount/navigation trace, not a claim of end-to-end feature completeness or production availability.

## 1. Canonical destinations versus shell owners

| Destination | Label | Catalogue type | Runtime evidence |
|---|---|---|---|
| home | Home | tab | Mounted tab panel: EnhancedFeedScreen (boundary: Feed) |
| discover | Discover | tab | Mounted tab panel: DiscoveryGridScreen (boundary: Discover) |
| matches | Matches | tab | Mounted tab panel: MatchScreen (boundary: Matches) |
| communities | Communities | tab | Mounted tab panel: CommunitiesScreen (boundary: Community) |
| messages | Messages | tab | Mounted tab panel: MessageScreen (boundary: Messages) |
| profile | Profile | tab | Mounted tab panel: ProfileScreen (boundary: Profile) |
| create | Create | overlay | Global composer/create overlay mounted at app-shell level |
| wallet | Wallet | overlay | Full-screen shell branch: PremiumWalletScreen (condition: walletOpen) |
| rewards | Rewards | overlay | Catalogue entry; resolve through shell state and destination handler |
| membership | Membership | overlay | Catalogue entry; resolve through shell state and destination handler |
| settings | Settings | overlay | Full-screen shell branch: SettingsScreen (condition: settingsOpen) |
| help | Help | overlay | Catalogue entry; resolve through shell state and destination handler |
| ecosystem | Ecosystem | overlay | Full-screen shell branch: GreenHavenEcosystemLazy (condition: ecosystemOpen) |
| marketplace | Marketplace | service | Full-screen shell branch: MarketplaceScreenLazy (condition: marketplaceOpen) |
| cart | Cart | overlay | Visible nav destination; cart state is coordinated through marketplace shell |

## 2. Mounted primary tab panels

| Tab | Boundary label | Mounted component |
|---|---|---|
| home | Feed | `EnhancedFeedScreen` |
| discover | Discover | `DiscoveryGridScreen` |
| matches | Matches | `MatchScreen` |
| communities | Community | `CommunitiesScreen` |
| messages | Messages | `MessageScreen` |
| profile | Profile | `ProfileScreen` |

## 3. Full-screen shell flows

| Flow | Shell condition | Component |
|---|---|---|
| GHC Wallet | `walletOpen` | `PremiumWalletScreen` |
| Settings | `settingsOpen` | `SettingsScreen` |
| Marketplace | `marketplaceOpen` | `MarketplaceScreenLazy` |
| GreenHaven Ecosystem | `ecosystemOpen` | `GreenHavenEcosystemLazy` |

Onboarding is a separate identity/onboarding gate and is not a primary destination tab.

## 4. Service registry status distribution

| Status | Entries |
|---|---:|
| ACTIVE | 16 |
| BETA | 0 |
| COMING_SOON | 27 |
| UNAVAILABLE | 0 |

- Registry entries detected: **43**.
- Service status is registry metadata; it must not be interpreted as proof of backend, operational, or commercial readiness.

## 5. Traceability still required

- Trace each mounted component through its hooks/providers into domain services and API endpoints.
- Trace API handlers into authorization, database/RPC, storage, realtime, and worker dependencies.
- Record role/ownership rules and data sensitivity for every mutation and read path.
- Add user-journey tests for deep links, back behavior, reload, focus restoration, and failure recovery.
- Add browser/device visual and accessibility evidence; static mount tracing does not replace runtime acceptance.

## 6. Limits

- The parser intentionally reports only statically recognizable shell ownership.
- Nested subviews, modal-only surfaces, conditional feature flags, server-rendered routes, and dynamically selected service focus need separate tracing.
- A component being mounted does not establish that its service is enabled, data is available, or a transaction succeeds.
