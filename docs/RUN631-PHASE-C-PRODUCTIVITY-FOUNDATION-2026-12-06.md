# RUN631 — Phase C Productivity Pro foundation

Version: `0.338.243`  
Status: source implementation packaged; database proposal not applied.

## Phase C roadmap alignment

Phase C is Productivity Pro, Automation Studio and cross-module analytics. This first tranche establishes an owner-isolated task workspace and a safe foundation for saved workflow templates. It does not yet run automations or claim cross-module metrics are complete.

## Delivered

- New `/productivity` workspace with task creation, status transitions, priority, project label, description, completion, deletion and summary counts.
- New authenticated `/api/productivity/tasks` GET/POST/PATCH/DELETE API.
- Server-side Premium entitlement gate `productivity_workspace`; ordinary Free/VIP/VVIP membership does not grant the capability.
- Durable fail-closed rate limits, bounded JSON input, strict status/priority allowlists, owner-filtered reads and mutations, private no-store responses.
- Three reusable task-prefill templates (weekly planning, research follow-up, creator campaign). Templates do not trigger external actions.
- SQL proposal creates an RLS-enabled owner-keyed task table, useful indexes, no direct anon/authenticated table grants, service-role-only access, and a narrowly scoped Premium entitlement update for verified currently active/trialing service 573 subscriptions.

## Activation gates

1. Review and apply `docs/database-proposals/RUN631_PRODUCTIVITY_TASKS_AND_ENTITLEMENT.sql` to Testnet through the approved migration workflow.
2. Verify `gh_productivity_tasks` exists, RLS is enabled, anon/authenticated have no table privileges, and service_role access works.
3. Confirm the Premium entitlement resolver returns `productivity_workspace` only for a valid Premium subscription; do not modify membership tiers or payment state.
4. Run authenticated owner-isolation tests against Testnet before enabling navigation/promoting the workspace.

## Not included / not claimed

- No task sharing, assignment, recurring tasks, notifications or reminders.
- No external automation execution, cron, email, messaging or payment actions.
- No cross-module earnings, wallet or reward aggregation. Those require a separate audited read-model with explicit source ownership and reconciliation rules.
- No database migration applied, GitHub push or Vercel deployment.

## Verification

Run `node scripts/check-run631-phaseC-productivity-foundation.mjs`. Full Next.js build/typecheck remains subject to the project's Node `^24.15.0` requirement and dependency installation.
