# RUN555 — Profile post-card and editor hardening

**Package:** `gh-connect@0.338.208`  
**Base:** RUN554 (`0.338.207`)  
**Status:** review candidate; RUN547 remains the accepted user-designated source of truth.

## Scope

This focused third pass follows RUN554's owner-profile audit. It addresses two remaining interaction gaps found during source inspection: profile post cards did not consume the `savedByMe` state already carried by profile engagement events, and the Edit Profile bottom sheet lacked complete modal-dialog keyboard semantics.

## Implemented upgrades — 20 controls

### 1. Profile post card — 10 controls
1. Preserve an explicit `savedByMe` value from the initial profile timeline response when supplied.
2. Accept the legacy snake-case `saved_by_me` response shape without inventing a default saved state.
3. Preserve the saved-state value in the paginated timeline mapper.
4. Keep engagement-event saved-state reconciliation on the active timeline post.
5. Pass the persisted saved-state value into `OwnPostCard`.
6. Retain explicit caller-provided `isSaved` as an override/positive signal.
7. Continue rendering through the canonical `EnhancedPostCard` with the `profile` surface.
8. Preserve the existing durable save mutation callback ownership.
9. Retain stable post-ID list keys.
10. Keep delete ownership and callback wiring unchanged.

### 2. Edit Profile dialog — 10 controls
1. Expose `role="dialog"` on the editor surface.
2. Expose `aria-modal="true"` to assistive technology.
3. Associate the dialog with its visible title through `aria-labelledby`.
4. Give the dialog a stable focus-management ref and programmatic focus fallback.
5. Move focus to the close control when the sheet opens.
6. Contain forward and reverse Tab navigation within the dialog.
7. Restore focus to the previously active control when the sheet closes.
8. Allow Escape to close the editor when no save is running.
9. Prevent Escape from dismissing an in-flight save.
10. Keep the close control disabled while a save is active.

## Verification

- RUN555 focused source-contract checker: 20/20.
- RUN554 profile readiness checker: 80/80.
- Phase 3 Profile: 16/16.
- Phase 4 Profile Identity Snapshot: 8/8.
- Phase 6 Profile Performance: 23/23.
- Phase 7 Premium Profile: 9/9.
- Phase 8 Profile & Matching: 14/14.
- Social Story/Profile Media UX: 13/13.
- Full `npm run verify:static`: passed.\n- Prebuild dry-run: 519 checks discovered; dry-run only.\n- TypeScript syntax transpilation: both changed TSX files passed syntax-only transpilation.\n- Documentation hygiene and project-truth checks passed after refreshing stale RUN483/RUN301/profile-tab assertions and registering the new current documentation.\n- ZIP integrity and SHA-256 recorded in release handoff.

## Limitations and release truth

- Project requires Node `^24.15.0`; available workspace runtime is Node 22.16.0. Do not interpret focused static checks as a full Next production build, dependency-backed typecheck or lint.
- Browser/device, two-account and live Pi Testnet acceptance remain outstanding.
- No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed.
- Production remains **NOT APPROVED**.
- RUN547 (`0.338.200`) remains the accepted user-designated baseline. RUN555 is a review candidate only.
