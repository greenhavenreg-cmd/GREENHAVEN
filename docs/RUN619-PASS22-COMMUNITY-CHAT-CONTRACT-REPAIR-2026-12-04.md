# RUN619 — Pass 22 Community Chat Contract Repair

Date: 2026-12-04
Base: RUN618 Operator Security and UX Hardening

## Deployment failure

Vercel stopped at prebuild check 218/580 in `scripts/check-pass22-community-outcomes.mjs`. Nine of ten Pass 22 assertions passed. The failing assertion searched for two obsolete presentation strings: `Board</span> = posts & events` and `Chat</span> = live member talk`.

## Finding

The product implementation already preserves the required separation. `HUB_TABS` exposes distinct `board` / `Posts` and `chat` / `Chat` destinations. The component renders independent `{tab === "board"}` and `{tab === "chat"}` sections. The Chat section explicitly describes Community Chat as separate from the Board and routes message access into the dedicated Messages experience. Community Chat is also separately classified from private group conversations by the existing messaging contracts.

The failure was therefore a stale test expectation left behind after the Community UI copy was cleaned up. Reintroducing the old explanatory labels into the product would regress the cleaner user-facing design.

## Change

Updated only the Pass 22 structural assertion. It now verifies the distinct Posts and Chat tab definitions, independent Board and Chat render branches, the Community Chat/Board separation, and handoff to the dedicated Messages experience. No product behavior, database schema, migration, financial logic, authorization, or deployment configuration was changed.

## Verification

- Pass 22 Community Outcomes: 10/10
- RUN617 Community visual system: 12/12
- RUN616 Community Chat membership automation: 12/12
- RUN542 Community experience: 14/14
- RUN543 Community production contracts: 26/26
- RUN544 Community depth contracts: 37/37
- RUN545 Messaging production contracts: 37/37

These are focused source checks, not a full 580-check prebuild or runtime build. Production remains NOT APPROVED pending operator Testnet receipt, migration application/verification, and supported Node 24 runtime build.
