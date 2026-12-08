# RUN632 — Phase C Productivity Expansion

Version: `0.338.244`  
Baseline: `0.338.243` RUN631  
Status: source implementation packaged; database activation gated.

## Delivered

- Expanded Productivity Pro workspace with task due-date entry and a chronological deadline calendar.
- Added project/workstream grouping and completion summaries derived from existing owner-scoped task records (`project_label`). This is intentionally a lightweight project grouping layer; it does not claim team collaboration or independent project entities.
- Added authenticated CRUD for saved Automation Studio workflow definitions.
- Workflow definitions are bounded to 12 manual steps, 100-character step titles, 400-character step details, and 12 KiB request bodies. The server normalizes each step and never accepts executable action types.
- Workflow state is limited to `draft` and `paused`. There is no trigger engine, execution queue, external action, scheduler, notification sender, publishing action, payment action or workflow runner in this release.
- Added `docs/database-proposals/RUN632_PRODUCTIVITY_AUTOMATION_WORKFLOWS.sql` for `gh_productivity_workflows`; it uses RLS, revokes browser-role table privileges, and grants table access only to `service_role`.
- Preserved additive Premium entitlement gating; Free/VIP/VVIP membership entitlements are not modified.

## Security and operational boundaries

- Every workflow endpoint authenticates the user, checks `productivity_workspace`, uses durable fail-closed rate limits and scopes every database query by the authenticated owner ID.
- Workflow JSON is treated as data only. No dynamic evaluation or external execution is introduced.
- Task/calendar/project views use the existing task API and are owner-isolated through the task endpoint.
- SQL remains a proposal; do not describe cloud workflow storage as active until the proposal is reviewed and applied to the intended Testnet database and verified.

## Verification

- RUN632 source-contract checks: 16 expected checks.
- Full Next.js production build, full TypeScript project check, PostgreSQL integration/concurrency checks and live Testnet behavior remain separate gates.
