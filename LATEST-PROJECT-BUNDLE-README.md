# Latest GreenHaven Project Bundle — RUN753

RUN753 adds persistent, actionable notifications for incoming connection requests and matching interests. Pending actions remain visible until resolved and route directly to the relevant in-app destination. Existing privacy, blocking, authentication and relationship restrictions remain in force. Mainnet withdrawals remain disabled. See `docs/releases/RUN753-PERSISTENT-PENDING-ACTION-NOTIFICATIONS-2026-12-19.md`.

# GreenHaven current project backup — RUN750

Date: 18 December 2026  
Project version: `0.338.285`  
Baseline: `GREENHAVEN-FULL-BRANCH-RECONCILIATION-2026-12-18-RUN749-MAINNET-WITHDRAWALS-DISABLED.zip`  
Current backup: `GREENHAVEN-FULL-BRANCH-RECONCILIATION-2026-12-18-RUN750-MAINNET-WITHDRAWALS-LOCKED.zip`

RUN750 extends the reconciled dual-environment project with explicit Mainnet withdrawal lockdown, Mainnet PIN/PIN-recovery API denial, hidden Mainnet withdrawal controls, and mandatory prebuild/static/Mainnet-release regression checks.

## Mainnet financial policy

Mainnet PI earnings withdrawals, legacy GHC-to-Pi withdrawals, withdrawal request creation, withdrawal execution, operator settlement and outgoing A2U remain disabled. PIN status/setup/change/recovery routes are denied on Mainnet before storage access. The Mainnet wallet and earnings dashboard do not expose withdrawal or reservation-release controls.

Testnet remains a separate environment. This Mainnet-only restriction does not itself activate or authorize Testnet withdrawals; Testnet outbound payout requests and execution remain separately gated and disabled by default.

## Verification

- Mainnet withdrawal-disabled source checker: 16/16.
- Withdrawal checker wiring regression: passed.
- Project truth: 11/11.
- Migration source manifest: 299/299.
- RUN683 Mainnet isolation: 17/17.
- RUN684 Mainnet boundary: 28/28.
- RUN694 Mainnet payout isolation: 16/16.
- RUN725 dual-environment integrity: 16/16.
- Migration layout and regression: passed (5/5 regression assertions).
- Prebuild inventory: 670 checks, including RUN749 withdrawal checker, regression test and documentation archive index check.
- Documentation archive index: 4/4; 55 historical records and 68 release records indexed.

The full static suite could not complete locally because the workspace has no installed `typescript` package. Local Node is 22.16.0; the project requires Node 24.15.0. Full Node 24.15.0 CI, typecheck, lint, production build, Testnet acceptance and Pi Browser/device acceptance remain required.

## GitHub and deployment status

- Draft PR #27: `https://github.com/greenhavenreg-cmd/GREENHAVEN/pull/27`.
- Head branch: `run750-mainnet-withdrawal-lockdown-20261218`.
- PR is not merged. Mainnet `main` has not been updated.
- The Testnet project preview is READY: https://greenhaven-testnet-myuq4k1mk-greenhavenreg-5659.vercel.app. All 673/673 prebuild checks passed, Next.js production compilation passed and static page generation passed (28/28). Duplicate intermediate queued deployments were canceled.
- No Mainnet Production deployment was created or promoted.
- No Supabase migrations were applied. Mainnet migration release remains held pending reconciliation of 127 unmatched rows in the dated source snapshot.

**Release decision:** source-level withdrawal restrictions are hardened; Mainnet is not production-approved and withdrawals remain disabled.

## RUN752 — Messaging and Marketplace User-Facing Error Improvements

- Preserved existing message-request, friendship/connection, recipient privacy, community membership, block/report and abuse-prevention restrictions.
- Added consistent user-facing copy for send/delivery failures, privacy restrictions, unavailable conversations, pending message requests, media upload errors and unsupported/oversized attachments.
- Corrected the direct-message failure fallback so a delivery issue is no longer mislabeled as a permission denial.
- Normalized marketplace saved-listing and listing-publication failures through the safe-toast boundary.
- RUN752 user-facing error contract: 11/11; RUN751 mobile repair contract: 10/10.
- Mainnet withdrawals remain disabled; no migrations, GitHub push, merge or deployment were performed for RUN752.

## RUN751 — Messaging and Marketplace Mobile Repair

- Responsive conversation header and narrow-screen overflow actions; participant name and presence text remain readable.
- Direct-message failure feedback no longer incorrectly directs private-message users to rejoin Communities; unsent drafts are restored.
- Marketplace listing grid spacing, focus visibility, narrow-screen card density and reduced-motion polish.
- RUN751 static contract: 10/10; see `docs/releases/RUN751-MESSAGING-MARKETPLACE-MOBILE-REPAIR-2026-12-18.md`.
- Runtime message delivery still requires two-account acceptance on each environment; no live-delivery success is claimed.


Latest local update: RUN754 extends actionable notifications across group chat, community activity, posts, marketplace listings/orders/reviews, and payment/transaction events. See `docs/releases/RUN754-CROSS-SERVICE-ACTIONABLE-NOTIFICATIONS-2026-12-19.md`.
