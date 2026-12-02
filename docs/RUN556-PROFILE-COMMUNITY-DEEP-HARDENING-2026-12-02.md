# RUN556 — Profile Community deep hardening

**Package:** `gh-connect@0.338.209`  
**Base:** RUN555 (`0.338.208`)  
**Status:** review candidate; RUN547 remains the accepted user-designated source of truth.

## Scope

This pass continues the owner-profile audit with a focused review of the Profile → Communities section and the private Dashboard overlay. It preserves the existing conversation/membership adapter as the sole membership projection source. It does not create a second membership authority, infer membership from local storage, or auto-enroll a Community member into its Chat.

## Implemented upgrades — 20 controls

### 1. Profile → My Communities — 10 controls
1. Add a typed normalization boundary for untrusted conversation context rows.
2. Reject malformed rows and blank Community identifiers before projection.
3. Normalize the viewer identity before resolving membership.
4. Memoize membership projection and reuse the existing canonical membership adapter.
5. Raise the profile display cap to 50 without changing the smaller Home preview default.
6. Deduplicate projected Communities by stable Community ID.
7. Keep the initial profile view compact with a six-Community preview.
8. Add an accessible expand/collapse action for the remainder of the bounded profile list.
9. Expose loading through `aria-busy`, live status and a distinct loading message.
10. Distinguish a missing signed-in identity from a verified empty membership list; retain an Explore action and clarify that Chat enrollment remains separate.

### 2. Profile Dashboard overlay — 10 controls
1. Associate the modal with its visible Dashboard title.
2. Give the dialog a stable programmatic focus target.
3. Move focus to the close control when the overlay opens.
4. Contain forward and reverse Tab navigation inside the overlay.
5. Handle Escape as an explicit close request.
6. Prevent background body scrolling while open.
7. Restore the prior body overflow value on close/unmount.
8. Restore focus to the previously focused invoking control when still connected.
9. Provide a focus fallback when no eligible child control exists.
10. Keep the overlay's dialog semantics and keyboard lifecycle in one effect tied to its open state.

## Verification

- RUN556 focused contract: 20/20 (10 Community + 10 Dashboard).
- Existing RUN555 profile-card/editor, RUN554 profile readiness, and full static verification are run as part of the registered static suite.
- Dependency-backed TypeScript, ESLint and Next production build require the repository's supported Node `^24.15.0`; the available workspace runtime is Node 22.16.0. They are not represented as passed.
- No browser/device, two-account, live Pi Testnet or Vercel acceptance is claimed.
- No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed.
- Production remains **NOT APPROVED**. RUN547 remains the accepted baseline; RUN556 is a review candidate only.
