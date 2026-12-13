# RUN557 — Profile and Community production hardening

**Package:** `gh-connect@0.338.210`  
**Parent candidate:** RUN556 (`0.338.209`)  
**Accepted source of truth:** RUN547 (`0.338.200`)  
**Status:** review candidate; production **NOT APPROVED**.

## Why this pass exists

The supplied Vercel deployment log showed that prebuild completed and Next.js compiled successfully, but the build then failed during TypeScript validation in `components/ghc/enhanced-feed-screen.tsx:558`. The code treated `page.nextCursor` as a string even though the canonical `refreshFeed` contract returns `{ before, beforeId } | null`. The string-only narrowing therefore made `.trim()` operate on `never`. RUN557 corrects the call site against the actual typed contract; it does not weaken or cast away the type.

## Implemented changes

### A. Feed/profile timeline pagination — ten controls

1. Read the canonical structured cursor object.
2. Require a safe-integer cursor timestamp.
3. Require a positive timestamp.
4. Require a string `beforeId`.
5. Require a non-empty trimmed `beforeId`.
6. Remove the impossible string-cursor narrowing that caused the reported TypeScript failure.
7. Preserve the existing owner-identity fence across page requests.
8. Preserve the request-generation fence against stale page commits.
9. Reveal a useful final short page even when no next cursor remains.
10. Fail closed when the canonical refresh capability is unavailable.

### B. Profile → My Communities — ten controls

1. Bound untrusted conversation input before projection.
2. Require non-empty Community IDs.
3. Bound Community IDs to 180 characters.
4. Reject control characters in Community IDs.
5. Normalize and bound the viewer identity.
6. Reject invalid control characters in the viewer identity.
7. Retain the canonical Community membership adapter as the authority.
8. Memoize the membership projection.
9. Deduplicate by stable Community ID.
10. Scope expanded presentation to the active viewer identity.

### C. Community Board and discussions — ten controls

1. Validate the structured Community Board cursor.
2. Refuse malformed cursors before requesting another page.
3. Stop pagination when the server returns a non-advancing cursor.
4. Merge canonical Board pages by stable post ID.
5. Memoize the visible filtered/sorted post projection.
6. Bound Board search to 120 characters.
7. Expose the selected filter through `aria-pressed`.
8. Expose the selected sort through `aria-pressed`.
9. Distinguish no filter matches from a genuinely empty Board and provide Clear filters.
10. Keep discussion drafts until the asynchronous post callback confirms success; show a retryable error on failure.

### D. Verified member directory — ten controls

1. Require durable server confirmation for the directory response.
2. Abort superseded directory requests.
3. Fence responses by request generation.
4. Fence responses by Community ID.
5. Sanitize and bound member identifiers.
6. Admit only HTTPS or safe same-origin profile image paths.
7. Merge appended pages by stable member ID.
8. Advance pagination using the raw server row count, not the deduplicated visible row count.
9. Stop `hasMore` pagination on an empty server page.
10. Add retry for unavailable directory reads and avoid misreporting unavailable data as an empty directory.

### E. Announcements, events and resources — ten controls

1. Serialize announcement publishing with a busy state.
2. Await the announcement persistence callback.
3. Preserve announcement text when persistence returns false.
4. Surface announcement failures with an accessible alert.
5. Bound announcement title and body lengths.
6. Require event start time to be in the future.
7. Require event end time to follow the start time.
8. Restrict optional event meeting links to HTTPS.
9. Preserve event drafts and show errors when validation or persistence fails.
10. Restrict resource URLs to HTTPS and preserve resource drafts after failed persistence.

### F. Community Chat boundary — ten controls

1. Model Chat access as loading, ready or unavailable.
2. Clear a previous positive access snapshot before a fresh check.
3. Fence Chat responses by request generation.
4. Show an explicit access-check loading state.
5. Fail closed when Chat access cannot be verified.
6. Offer a retry action for an unavailable access check.
7. Require Community membership, Chat policy enablement and explicit Chat membership before opening Chat.
8. Keep Chat creation as an explicit owner action.
9. Keep Chat joining as a separate explicit member action.
10. Preserve the invariant that Community membership does not automatically enroll a member in Chat.

## Verification

- RUN557 focused source contract: **61/61**.
- RUN556 focused profile Community/Dashboard contract retained and rerun: 20/20.
- RUN555 post-card/editor contract retained and rerun: 20/20. RUN554 profile production readiness: 80/80.
- Full `npm run verify:static`: passed (exit 0).
- `node scripts/run-prebuild-checks.mjs --dry-run`: 521/521 checks discovered; dry-run only.
- Project truth: 11/11; release hygiene: 17/17; Run #301 release gate: 20/20; dependency-lock integrity and documentation hygiene passed.
- TypeScript/TSX syntax transpilation: passed for `enhanced-feed-screen.tsx`, `premium-community-hub.tsx`, `profile-my-communities.tsx` and `communities-screen.tsx`.
- Updated legacy regression assertions whose previous string-cursor and deduplicated-offset assumptions no longer matched the canonical structured cursor and raw-server-offset contracts.
- The supplied Vercel log is evidence that the previous candidate passed prebuild and webpack compilation but failed at TypeScript validation. RUN557 fixes that exact source mismatch; this is not a claim that a new Vercel deployment has succeeded.
- Workspace Node is 22.16.0; project requires Node `^24.15.0`. Dependency-backed typecheck, lint and Next.js production build still need the supported runtime.
- No browser/device, two-account or live Pi Testnet acceptance is claimed.
- No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed.

RUN547 remains the accepted user-designated source of truth. RUN557 is a review candidate only. Production remains **NOT APPROVED**.
