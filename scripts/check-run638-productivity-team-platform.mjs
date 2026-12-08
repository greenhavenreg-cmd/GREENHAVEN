import fs from 'node:fs'
const read = p => fs.readFileSync(p, 'utf8')
const sql = read('docs/database-proposals/RUN638_PRODUCTIVITY_TEAM_RECURRENCE_REMINDERS_APPROVALS.sql')
const proposalMirror = read('supabase/proposals/20261207_run638_productivity_team_platform.sql')
const collaboration = read('app/api/productivity/collaboration/route.ts')
const recurrence = read('app/api/productivity/recurrence/route.ts')
const reminders = read('app/api/productivity/reminders/route.ts')
const approvals = read('app/api/productivity/approvals/route.ts')
const analytics = read('app/api/productivity/team-analytics/route.ts')
const tasks = read('app/api/productivity/tasks/route.ts')
const projects = read('app/api/productivity/projects/route.ts')
const milestones = read('app/api/productivity/milestones/route.ts')
const ui = read('components/ghc/productivity-workspace.tsx')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const release = read('lib/app-release.ts')
const checks = [
  ['release metadata remains aligned with the current candidate', /^0\.338\.\d+$/.test(pkg.version) && lock.version === pkg.version && lock.packages[''].version === pkg.version && release.includes(pkg.version)],
  ['team membership has a project-owner composite FK', /foreign key \(owner_id,project_id\)[\s\S]*references public\.gh_productivity_projects\(owner_id,id\)/i.test(sql)],
  ['membership roles are allow-listed', /role in \('admin','editor','member','viewer'\)/i.test(sql)],
  ['membership rows have unique project/account identity', /unique\(project_id,member_user_id\)/i.test(sql)],
  ['invites target auth user UUIDs, not unverified email', /invitee_user_id uuid not null references auth\.users\(id\)/i.test(sql) && !/invitee_email/i.test(sql)],
  ['pending invitation duplicates are constrained', /where status='pending'/i.test(sql)],
  ['invitation expiry and accepted timestamp are represented', /expires_at timestamptz/i.test(sql) && /accepted_at timestamptz/i.test(sql)],
  ['invitation recipients can be resolved from canonical verified Pi usernames', /getByPiUsername\(inviteeInput\)/.test(collaboration) && /invitee_user_id uuid not null references auth\.users\(id\)/i.test(sql)],
  ['Pi username identity lookup escapes SQL LIKE wildcard characters', /exactLikePattern = key\.replace/.test(read('lib/server/identity/pi-identity-store.ts')) && /ilike\.\$\{exactLikePattern\}/.test(read('lib/server/identity/pi-identity-store.ts'))],
  ['invitation acceptance is authenticated to invitee', /invitee_user_id=p_user_id/.test(sql) && /gh_productivity_accept_invitation/.test(collaboration)],
  ['invitation acceptance checks expiry', /INVITATION_EXPIRED/.test(collaboration)],
  ['invitation acceptance upsert is idempotent and atomic', /on conflict\(project_id,member_user_id\) do update/i.test(sql) && /for update/i.test(sql)],
  ['admin membership can manage a project team', /role=eq\.admin/.test(collaboration) && /managerProject/.test(collaboration)],
  ['team role changes and member removal are owner/admin scoped', /managerProject\(projectId, g\.userId\)/.test(collaboration) && /member_role_changed/.test(collaboration) && /invitation_revoked/.test(sql)],
  ['task assignment is persisted on task records', /add column if not exists assigned_to uuid/i.test(sql)],
  ['task assignment requires active non-viewer member', /ASSIGNEE_NOT_ACTIVE_PROJECT_MEMBER/.test(tasks) && /canBeAssignedProductivityTask/.test(tasks) && /return role === "admin" \|\| role === "editor" \|\| role === "member"/.test(read('lib/server/productivity/contracts.ts'))],
  ['members can update status only while editors/admins can edit assigned-task details', /ASSIGNEE_STATUS_ONLY/.test(tasks) && /canEditDetails/.test(tasks) && /ASSIGNEE_FIELDS_NOT_ALLOWED/.test(tasks) && /task_updated/.test(sql) && /Edit details/.test(ui)],
  ['assigned editors/admins can persist task detail edits through the authenticated PATCH endpoint', /const saveAssignedTask=async\(task:Task\)/.test(ui) && /method:"PATCH"/.test(ui) && /title:nextTitle,description:assignedEditDescription,priority:assignedEditPriority,dueAt:/.test(ui) && /editingAssignedTask!==task.id/.test(ui) && /ASSIGNEE_FIELDS_NOT_ALLOWED/.test(tasks)],
  ['assigned task visibility requires active membership', /gh_productivity_project_members\?member_user_id/.test(tasks) && /role !== "viewer"/.test(tasks)],
  ['recurrence frequency and interval are bounded', /frequency in \('daily','weekly','monthly'\)/i.test(sql) && /interval_count between 1 and 30/i.test(sql)],
  ['recurrence weekdays are validated', /weekdays_valid/i.test(sql) && /array\[0,1,2,3,4,5,6\]/i.test(sql)],
  ['one active recurrence rule per source task is enforced', /one_active_per_task/i.test(sql)],
  ['occurrences are unique per rule and date', /unique\(rule_id,occurrence_on\)/i.test(sql)],
  ['occurrence generation uses a locked rule row', /for update/i.test(sql)],
  ['occurrence generation is an atomic database function', /function public\.gh_productivity_generate_occurrences/i.test(sql) && /security invoker/i.test(sql)],
  ['occurrence generator is callable only by service role', /revoke all on function[\s\S]*from public,anon,authenticated/i.test(sql) && /to service_role/i.test(sql)],
  ['recurrence generation is explicit and manual', /action === "generate"/.test(recurrence) && /No trigger or cron worker is installed/i.test(sql)],
  ['reminder preferences persist timezone and quiet window', /quiet_start time/i.test(sql) && /quiet_end time/i.test(sql) && /timezone text/i.test(sql)],
  ['reminder queue is durable and deduplicated', /gh_productivity_reminder_queue/i.test(sql) && /gh_productivity_reminder_dedupe_idx/i.test(sql) && /recipient_user_id uuid not null/i.test(sql) && /payload->>'subjectId'/i.test(sql)],
  ['reminder queue supports task, milestone and approval reminders', /task_due','milestone_due','approval_pending/i.test(sql) && /milestone_due/.test(reminders) && /approval_pending/.test(reminders)],
  ['reminder queue honors disabled preferences', /REMINDERS_DISABLED/.test(reminders)],
  ['assigned members can queue their own task reminders', /TASK_NOT_ASSIGNED_TO_USER/.test(reminders) && /ACTIVE_ASSIGNMENT_REQUIRED/.test(reminders)],
  ['active project members can queue milestone reminders for themselves', /ACTIVE_PROJECT_MEMBERSHIP_REQUIRED/.test(reminders)],
  ['reminder delivery remains disabled', /deliveryEnabled:false/.test(reminders) && /delivery worker\/provider intentionally remains disabled/i.test(sql)],
  ['approvals bind to a project and reviewer', /reviewer_user_id uuid references auth\.users\(id\)/i.test(sql) && /requested_by uuid references auth\.users\(id\)/i.test(sql) && /foreign key \(owner_id,project_id\)/i.test(sql)],
  ['approval subjects are checked against project-owned records', /APPROVAL_SUBJECT_NOT_FOUND/.test(approvals)],
  ['only assigned reviewer can decide a pending approval', /reviewer_user_id=p_reviewer_user_id and status='pending'/i.test(sql) && /gh_productivity_decide_approval/.test(approvals)],
  ['approval decision requires active project membership', /ACTIVE_PROJECT_MEMBERSHIP_REQUIRED/.test(sql) && /status='active'/i.test(sql)],
  ['approval decisions are one-way and timestamp-consistent', /status in \('approved','rejected'\)\) = \(decided_at is not null\)/i.test(sql) && /for update/i.test(sql)],
  ['approval request, decision and audit event are atomic', /gh_productivity_request_approval/i.test(sql) && /gh_productivity_decide_approval/i.test(sql) && /approval_requested/.test(sql) && /approval_decided/.test(sql)],
  ['team analytics are project membership scoped', /PROJECT_NOT_FOUND/.test(analytics) && /gh_productivity_project_members/.test(analytics)],
  ['team analytics report assignee completion and overdue counts', /byAssignee/.test(analytics) && /completionRate/.test(analytics) && /overdue/.test(analytics)],
  ['team activity is append-style event data', /gh_productivity_activity/.test(sql) && /task_assigned/.test(sql) && /approval_decided/.test(sql)],
  ['task and milestone lifecycle events are recorded', /task_completed/.test(tasks) && /milestone_updated/.test(milestones)],
  ['shared projects are returned to active members only', /member_user_id=eq\.\$\{encodeURIComponent\(result\.auth\.userId\)\}/.test(projects) && /status=eq\.active/.test(projects)],
  ['shared project milestones are read-only to members', /ownerId = String\(member\.data\[0\]\.owner_id\)/.test(milestones)],
  ['new tables enable RLS and revoke direct client grants', /enable row level security/i.test(sql) && /revoke all on table public\.%I from public, anon, authenticated/i.test(sql)],
  ['RLS-audited Supabase proposal mirror matches reviewed documentation SQL', proposalMirror === sql],
  ['new routes use authenticated users and fail-closed durable throttling', [collaboration,recurrence,reminders,approvals,analytics].every(x=>x.includes('resolveAuthenticatedUser') && x.includes('onUnavailable:"deny"') || x.includes('onUnavailable: "deny"'))],
  ['UI exposes Team view and membership management', /label:"Team"/.test(ui) && /inviteMember/.test(ui) && /Accept/.test(ui) && /Revoke/.test(ui)],
  ['invitees can load and accept a global invitation inbox without a project selected', /collaboration\",\{credentials:\"include\",cache:\"no-store\"\}/.test(ui) && /Your project invitation inbox/.test(ui) && /setTeamProjectId\(d\.projectId\)/.test(ui)],
  ['UI exposes task assignment and recurring occurrence generation', /Task assignment/.test(ui) && /Generate next 10/.test(ui)],
  ['UI exposes reminders and approvals', /Reminder preferences and queue/.test(ui) && /My approval inbox/.test(ui)],
  ['shared project members retain personal reminder preferences and queues', /<article className=\"space-y-2 rounded-xl border border-border bg-card p-3\"><h3 className=\"text-xs font-bold\">Reminder preferences and queue/.test(ui)],
  ['UI distinguishes read-only shared project access', /Shared project milestones are read-only/.test(ui) && /projectItems\.find\(p=>p\.id===selectedProject\)\?\.shared/.test(ui)],
  ['UI keeps reminder and recurrence execution manual', /Generation is manual and duplicate-safe/.test(ui) && /delivery is intentionally disabled/.test(ui)],
  ['all RUN638 API handlers and the UI are present', [collaboration,recurrence,reminders,approvals,analytics].every(Boolean) && ui.includes('Team workspace')],
]
let failed=0
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++ }
console.log(`${checks.length-failed}/${checks.length} RUN638 checks passed`)
if (failed) process.exit(1)
