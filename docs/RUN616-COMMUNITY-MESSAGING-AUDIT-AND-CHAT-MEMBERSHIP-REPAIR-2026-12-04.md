# RUN616 — Community & Messaging Audit / Chat Membership Repair

## User-reported defect
A person who had already joined a Community was asked to perform another separate “Join community chat” action before chatting with the same members. This duplicated the membership journey.

## Product decision
- `gh_community_members` remains the canonical Community membership authority.
- Community Chat privacy `members`: active Community members automatically receive chat access; no second join action.
- Community Chat privacy `approval`: members request access and only the owner can approve.
- The owner is always enrolled in the chat they create.
- Leaving, removal, or loss of active membership revokes the corresponding conversation grant.
- Ordinary private group conversations remain distinct and are unaffected.

## Implementation
- Added `20261204120000_run616_community_chat_membership_automation.sql` with a pinned-search-path SECURITY DEFINER membership trigger.
- Creating a Members-policy chat enrols all existing active members; future membership grants are synchronized automatically.
- Existing Members-policy chats are backfilled for active members.
- Inactive membership revokes chat access; Approval-policy remains explicit.
- Updated Community UI to remove the redundant Join Chat button for Members policy while retaining retry/fail-closed states and approval requests.
- Message send/history paths remain membership-checked and cannot self-enrol users.
- Corrected a stale RUN501 assertion to match the actual Lucide icon imports.

## Audit coverage
Focused checks cover Community directory/search, creation, membership, roles/governance, invitations, events/resources/polls, member directory, mute state, chat authorization/revocation, Messages inbox and private-group classification, thread history, attachments/shared media, unread counts, notifications, bounded requests, rate limits, and idempotency.

## Operator gates
Source-only repair. The migration has not been applied to Testnet or Mainnet. Apply and verify on Testnet first: Members policy auto-access; Approval policy owner review; leave/removal/ban revocation; rejoin behavior; then run the complete Node 24 prebuild/runtime build and obtain the operator Testnet receipt. Production remains NOT APPROVED until all gates pass.
