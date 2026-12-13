# RUN554 — Profile card and user profile second-pass production readiness

**Package:** `gh-connect@0.338.207`  
**Base:** RUN553 (`0.338.206`)  
**Status:** review candidate; RUN547 remains the accepted user-designated source of truth.

## Scope

This pass audits the owner profile from the hero and profile card through section navigation, timeline/post cards, media library, Communities, marketplace listings, About, professional/business identity and achievements. It preserves the existing Next.js/Supabase domain architecture, viewer-authorized profile-content API, canonical membership adapter, social-post card implementation, and separation between Community membership and Community Chat participation.

## Implemented upgrades — 80 controls

### 1. Profile shell and identity card
1. Use the isolated shell readiness slice to avoid treating initial context hydration as completed.
2. Keep profile content scoped to the active identity ID.
3. Prevent prior-account timeline content from being rendered as the new account's timeline.
4. Retain owner-ID filtering on profile timeline rows.
5. Keep the private Dashboard secondary to the social profile, only surface its entry on the Posts section, and group identity results, professional identity and achievements there.
6. Keep profile-photo and cover-photo editing as explicit actions.
7. Keep image viewing separate from edit actions.
8. Use the shared media lightbox for full-screen viewing.
9. Suppress timeline/media tab counts until the authoritative profile timeline has loaded for the active identity.
10. Preserve locale-aware compact stat formatting.

### 2. Profile section navigation
1. Retain the canonical Posts, Media, Listings, Communities and About sections.
2. Preserve accessible tablist/tab semantics.
3. Give every tab a valid reference to the single active panel.
4. Expose selection through `aria-selected`.
5. Keep inactive tabs out of sequential keyboard navigation.
6. Support ArrowLeft and ArrowRight navigation.
7. Support Home and End navigation.
8. Scroll the selected tab into view on narrow screens.
9. Clamp displayed counts to finite, nonnegative integers.
10. Measure horizontal overflow and observe resize changes.

### 3. Profile timeline and post cards
1. Load timeline content through the viewer-authorized profile API.
2. Use `cache: no-store` for account-sensitive timeline reads.
3. Abort stale initial timeline requests.
4. Keep synchronous pagination single-flight protection.
5. Abort pagination when the active identity changes.
6. Require complete, safe pagination cursors before exposing Load older posts.
7. Deduplicate appended posts by canonical post ID.
8. Distinguish timeline load failure from a genuinely empty timeline and expose retry.
9. Reuse the canonical enhanced post card for owner posts.
10. Preserve owner actions for delete, edit, archive and insights.

### 4. Media and content library
1. Render photo items in the profile media grid.
2. Render video items in the profile media grid.
3. Render published PDF/document items in the profile media grid.
4. Align the media empty-state condition with all supported media types.
5. Distinguish media loading and partial-read failure from a confirmed empty profile, and update the empty-state copy to include published documents.
6. Load library content from the viewer-authorized profile API without shared caching.
7. Cancel stale initial library reads.
8. Check abort state after response parsing before mutating state.
9. Use a synchronous pagination lock and release it only for the matching request.
10. Validate both pagination cursor fields and distinguish unavailable content from a confirmed empty result.

### 5. Community membership on profiles
1. Read Communities-tab rows from the messaging/community domain slice, not the profile slice.
2. Gate the membership empty state on shell readiness.
3. Derive rows from the canonical Community membership adapter.
4. Keep local storage out of membership authority.
5. Deduplicate cards by canonical Community ID.
6. Distinguish unresolved membership data from a confirmed empty list.
7. Provide an Explore Communities action for confirmed empty state.
8. Require a nonblank viewer identity before deriving memberships.
9. Give Community cards descriptive accessible names.
10. Keep Community opening separate from Community Chat enrollment.

### 6. Marketplace listings
1. Fetch listings only while the Listings tab is active.
2. Restart/cancel the scoped listing effect when the active identity changes.
3. Reject responses that belong to a different active authenticated identity.
4. Keep failed listing reads distinct from an empty listing catalogue.
5. Provide an explicit retry action.
6. Deduplicate listing rows by canonical listing ID.
7. Reject non-finite and negative price values.
8. Do not silently interpret unknown currency codes as GHC.
9. Render Pi and GHC as separate currency rails.
10. Render a known listing status or an explicit unavailable fallback.

### 7. About, professional identity and achievements
1. Preserve editable personal identity fields in About.
2. Refresh an idle professional/business draft when canonical profile props change.
3. Never overwrite an in-progress editor draft during editing or saving.
4. Require HTTPS for professional portfolio links.
5. Suppress referrer leakage on external portfolio links.
6. Preserve native text limits for professional/business editor fields.
7. Prevent duplicate professional identity saves.
8. Keep achievements reads account-scoped and abortable.
9. Distinguish achievements-service failure from a genuine empty achievement list and provide retry.
10. Clamp reputation progress to valid 0–100 accessible meter bounds.

### 8. Release and source hygiene
1. Synchronize package and lockfile version.
2. Synchronize the app release version.
3. Record RUN554 as a review candidate, not an accepted baseline.
4. Document all 80 controls.
5. Record the Node runtime limitation.
6. Avoid claiming a live deployment or database mutation.
7. Register the focused profile contract script.
8. Include the focused profile contract in static verification.
9. Include the focused profile contract in prebuild checks.
10. Keep RUN547's accepted-source designation explicit.

## Verification results

- RUN554 profile contract: 80/80.
- Phase 3 Profile & Dashboard: 15/15.
- Phase 3 Profile Identity: 16/16.
- Phase 4 Profile Identity Snapshot: 8/8.
- Phase 6 Profile Performance: 23/23.
- Phase 7 Premium Profile Experience: 9/9.
- Phase 8 Profile & Matching: 14/14.
- Social Story/Profile Media UX: 13/13.
- RUN512 Testnet Profile Parity: 49/49.
- RUN553 composer/Community: 55/55; RUN552 composer: 27/27; RUN550 composer/Community: 18/18.
- RUN547 Discovery/Community: 52/52; RUN546 Discovery/Community: 40/40; RUN543 Community: 26/26; RUN544 Community: 37/37; RUN545 Messaging: 37/37.
- Project truth: 11/11; release hygiene: 17/17; dependency lock integrity passed; migration inventory synchronized (254 files).
- Six changed profile TSX files passed TypeScript syntax transpilation with zero syntax diagnostics.
- Prebuild dry-run discovered 518 checks; dry-run only.

## Verification boundary

These focused checks are source-contract checks, not browser or device end-to-end tests. TypeScript/TSX syntax transpilation is performed with the globally available TypeScript compiler API. The project requires Node `^24.15.0`; this workspace runs Node `22.16.0`, so the full supported-runtime prebuild, dependency-backed typecheck/lint and Next.js production build remain outstanding. Live Testnet, two-account and device acceptance remain outstanding.

No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change was performed. Production remains **NOT APPROVED**.
