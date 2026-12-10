# ADR-0001 — Canonical navigation authority

- **Status:** Accepted for source-level architecture; runtime validation remains open
- **Date:** 2026-12-03
- **Decision owner:** GreenHaven platform architecture
- **Scope:** App Router shell, primary tabs, secondary destinations, overlays, aliases and service navigation

## Context

The repository contains two navigation metadata modules with materially different tab sets. The mounted shell imports `lib/navigation/destinations.ts`; `lib/navigation/primary-tabs.ts` carries an older four-item type and secondary-destination list. Treating both as active authorities risks divergent labels, route resolution and deep-link behavior.

## Decision

1. `lib/navigation/destinations.ts` is the canonical destination metadata and alias-resolution authority.
2. `components/ghc/app.tsx` is the runtime shell rendering and transition authority. It owns which component is mounted for a destination.
3. `lib/navigation/service-registry.ts` is the service availability authority (`ACTIVE`, `BETA`, `COMING_SOON`, `UNAVAILABLE`) and does not independently grant access.
4. `lib/navigation/primary-tabs.ts` is deprecated compatibility metadata. New consumers must not be added. Removal requires a full import scan, route alias test and external deep-link compatibility check.
5. The visible bottom navigation remains exactly Home, Discover, Messages, Communities, Cart and Profile. Matches remains a secondary/deep-link tab. Wallet, Rewards, Membership, Settings, Help, Ecosystem and Create remain secondary/overlay destinations.
6. Marketplace and Cart are distinct destinations. Marketplace aliases must never collapse into Discover or Cart.

## Consequences

- New navigation work updates the canonical catalogue and shell mapping together.
- A destination's registry status is not a substitute for API authorization or service readiness.
- Alias resolution is backwards-compatible by default; removals require explicit migration evidence.
- Static tests validate metadata consistency; browser tests must validate open, close, back, reload, deep link, keyboard and focus behavior.

## Rejected alternatives

- Keeping both tab lists authoritative: rejected because the shell already imports one and the other is stale.
- Moving rendering into the catalogue: rejected because metadata and UI lifecycle have different responsibilities.
- Treating all catalogue entries as active: rejected because service and access readiness are independent.
