# RUN558 — Rewards deep hardening and Community build repair

**Package:** `gh-connect@0.338.211`  
**Parent candidate:** RUN557 (`0.338.210`)  
**Accepted baseline:** RUN547 (`0.338.200`) remains accepted; RUN558 is review-only.

## Why this pass exists

The supplied RUN557 Vercel log showed all 521 prebuild checks and webpack compilation passing, followed by TypeScript failing because `viewerId` was declared after the memoized Community Board projection that referenced it. RUN558 moves the identity read before that memo without changing membership, moderation, or Chat authorization rules.

The requested Rewards audit covered the Rewards Centre's balance summary, opportunities, challenges, reward history, achievements, the post-reward analytics sheet, and the daily reward experience. Existing GHC/Pi separation and server-authoritative claim rules are preserved.

## Implemented upgrades

### Rewards overview and balance
1. Corrected the Community Board viewer declaration order exposed by Vercel's typecheck.
2. Retained the WalletRead provider as the primary GHC balance authority.
3. Kept the social economy endpoint explicitly labelled as fallback rather than silently merging authorities.
4. Preserved unknown balances as unavailable rather than displaying a false zero.
5. Kept Available, Pending and Locked balances distinct and clearly labelled.
6. Reset economy presentation when the account owner changes.
7. Retained bounded, abortable economy reads.
8. Rehydrates the shared wallet authority on wallet synchronization events.
9. Keeps Pi withdrawal actions routed to Wallet rather than creating a duplicate payout interface.
10. Preserves the separation between GHC rewards, Pi withdrawals and achievement-only missions.

### Opportunities
1. Explicit configured-rules empty state.
2. Informational policy labels on configured rules.
3. Clear statement that activity-based GHC issuance is disabled where shown.
4. Stable rule IDs for list keys.
5. Human-readable description with stable-ID fallback.
6. Validation requirement surfaced without implying credit.
7. Distinct Opportunities tab and section identity.
8. Daily claim routed to its existing Home experience.
9. Pi cashback kept in its dedicated summary component.
10. Referral sharing kept in its dedicated component.

### Challenges
1. Guidance is distinguished from verified progress.
2. Mission verification uses the server progress reporter.
3. Verification is single-flight.
4. Verification status is announced.
5. Completed achievements require durable server unlocks.
6. Unsupported mission cards remain locked.
7. Client-only completed progress remains pending validation.
8. Empty mission state is explicit.
9. Offline verification is communicated.
10. Rewards tabs now expose a labelled tabpanel relationship.

### Reward history
1. Cursor strings are normalized and bounded.
2. Cursor control characters are rejected.
3. Repeated cursors stop pagination.
4. Non-advancing cursors stop pagination.
5. Server page rows are capped at 50.
6. Amounts must be finite and positive.
7. IDs and timestamps are validated.
8. Rows are fenced to the active account.
9. Pages merge and deduplicate by transaction ID, then sort newest first.
10. Filter changes clear cursor history to avoid reusing stale pagination state.

### Achievements
1. Durable server response is required.
2. Unknown achievement input is normalized at a typed boundary.
3. Achievement identifiers are bounded.
4. Control characters and duplicates are rejected.
5. Unlock timestamps must be valid and positive.
6. Duplicate IDs are removed.
7. Achievements sort newest first.
8. Hydration has a visible loading state rather than a premature empty state.
9. Failed loading remains distinct from a genuinely empty collection.
10. Retry rehydrates server records.

### Post-reward analytics
1. Post IDs are validated before network requests.
2. Control characters are rejected.
3. Reward detail requires durable server confirmation.
4. Response post ID must match the requested post.
5. Invalid responses clear prior reward data rather than leaving stale reward values visible.
6. Approval gauge percentages are clamped.
7. Creator and curation allocations must be non-negative.
8. Reported allocation totals must be finite and positive.
9. Allocations cannot exceed the reported reward total beyond a small rounding tolerance.
10. Engagement signals remain explicitly separate from GHC issuance and guaranteed payment.

### Daily rewards
1. Synchronous single-flight claim guard retained.
2. Offline claims are blocked.
3. Claims use the server endpoint.
4. Failed claims remain retryable.
5. Only server-reported amount is announced as credited.
6. Already-claimed responses do not award local XP twice.
7. Wallet synchronization follows server confirmation without optimistic credit.
8. Claim events carry server-confirmation metadata.
9. Lagos reward-day boundary remains canonical.
10. Daily claims remain pending for the documented 48-hour maturity period.

## Verification

- RUN558 focused contract: **72/72** (71 section controls plus release identity).
- RUN557 focused Community/profile contract: 61/61.
- RUN556 focused profile contract: 20/20 after updating its package-version expectation.
- RUN555 focused profile card/editor contract: 20/20.
- RUN554 profile readiness contract: 80/80.
- `npm run verify:static`: passed (exit 0), including the new RUN558 gate.
- `node scripts/run-prebuild-checks.mjs --dry-run`: discovered 522 checks; dry-run only.
- TypeScript `transpileModule` syntax checks: zero syntax diagnostics in `premium-community-hub.tsx`, `rewards-centre-screen.tsx` and `post-reward-panel.tsx`. This is syntax validation, not a full semantic typecheck.
- Documentation hygiene, release hygiene (17/17), project truth (11/11), Run #301 (20/20), Priority 3 Rewards (24/24), RUN483 list-failure truth (14/14) and dependency-lock integrity passed.
- `npm run prebuild` was attempted but correctly stopped immediately because the workspace has Node 22.16.0 and the project requires Node `^24.15.0`. No dependency-backed Next build/typecheck/lint is claimed; rerun under Node 24.15.0.

## Release boundary

RUN547 remains the accepted user-designated source of truth. RUN558 is a review candidate only. No Supabase migration was applied, no remote data was mutated, no Git push was made, and no Vercel deployment was performed. Production remains **NOT APPROVED** pending supported-runtime build and live acceptance.
