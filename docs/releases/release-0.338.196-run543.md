# Release candidate 0.338.196 — RUN543

Community production-readiness candidate derived from RUN542. Fixes server-authoritative membership state, prevents Community join from implicitly granting Chat membership, narrows Community conversation classification, adds outgoing request read/cancel APIs and restricted RPCs, wires event/resource publishing forms to durable platform APIs, and makes RSVP cancellation server-confirmed.

Source candidate only. Migration `20261201170300_run543_community_outgoing_join_requests.sql` is not applied. No deployment or remote database change has occurred. See `docs/UPGRADE-WORKLOG-0.338.196.md`.
