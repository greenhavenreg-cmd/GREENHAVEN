# Upgrade worklog — 0.338.207 / RUN554

1. Audited the profile screen, profile hero/card, section tabs, owner timeline, enhanced post cards, media tab, content library, Communities tab, marketplace listings, About, professional/business showcase and achievements.
2. Corrected the Communities tab to consume the messaging/community slice instead of the profile context, which did not expose conversations.
3. Added shell-readiness handling so a boot-time empty conversation array is not immediately presented as a confirmed no-memberships result.
4. Corrected the profile media grid to include PDF/document items already counted by the tab and recognized by the content library.
5. Prevented account-scoped listing responses from crossing an identity transition; listing requests are restarted with the active identity and stale results are rejected.
6. Prevented unknown listing currency values from being silently rendered as GHC; malformed prices and unknown statuses now have explicit unavailable fallbacks.
7. Added canonical listing-ID deduplication and retained distinct failure/retry versus empty-catalogue states.
8. Hardened timeline and content-library pagination against incomplete cursors, duplicate requests, stale requests and duplicate appended rows.
9. Corrected tab-panel relationships so all profile tabs reference the single rendered active panel, and normalized tab counts.
10. Kept the private Dashboard entry secondary to the Posts timeline rather than repeating it across Media, Listings, Communities and About; moved identity results, professional identity and achievements into that private dashboard so the public-facing profile remains social-first.
11. Refreshed the professional/business editor's idle draft when canonical profile data changes without overwriting in-progress edits.
12. Added an explicit achievements retry state so service failure is not silently represented as an empty achievements list.
13. Clamped the reputation progress meter to valid accessible bounds.
14. Added 80 documented profile production-readiness controls and a focused source-contract checker registered with static verification and prebuild checks.
15. Preserved RUN547 as the accepted source baseline and recorded RUN554 only as a review candidate.

## Verification and limitations

- Focused profile contract: 80/80 source-contract checks passed after final checker alignment.
- TypeScript/TSX syntax transpilation: 6/6 changed profile TSX files passed syntax-only transpilation.
- ZIP integrity: verified; final archive SHA-256 is recorded in the release handoff.
- Runtime: Node 22.16.0; project requires Node `^24.15.0`.
- Focused regression contracts passed: Profile Dashboard 15/15; Profile Identity 16/16; Identity Snapshot 8/8; Profile Performance 23/23; Premium Profile 9/9; Profile Matching 14/14; Story/Profile Media 13/13; Testnet Profile Parity 49/49; RUN553 composer 55/55; RUN552 composer 27/27; RUN550 composer/Community 18/18; RUN547 Discovery/Community 52/52; RUN546 Discovery/Community 40/40; RUN543 Community 26/26; RUN544 Community 37/37; RUN545 Messaging 37/37; Project Truth 11/11; Release Hygiene 17/17; dependency lock and migration inventory passed.
- Prebuild dry-run discovered 518 checks; dry-run only.
- Full supported-runtime prebuild, dependency-backed typecheck/lint/Next build, browser/device and live Testnet acceptance are not claimed.
- No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change.
- Production remains NOT APPROVED.
