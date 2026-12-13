/**
 * Cross-service workflow contracts shared by GreenHaven's eleven active
 * modules. These helpers describe client/workflow state only; they never grant
 * permission, settle money, mutate canonical records, or replace server RPCs.
 */

export const ACTIVE_WORKFLOW_MODULES = [
  "community",
  "gh-chat",
  "connections",
  "matches",
  "marketplace",
  "orders",
  "wallet",
  "ghc",
  "pi-payments",
  "rewards",
  "membership",
] as const

export type ActiveWorkflowModule = (typeof ACTIVE_WORKFLOW_MODULES)[number]
export type WorkflowAsset = "GHC" | "PI"
export type WorkflowSyncState =
  | "idle"
  | "pending"
  | "confirmed"
  | "retryable"
  | "attention"
  | "offline"
  | "unknown"

const MODULE_ACTIONS: Record<ActiveWorkflowModule, readonly string[]> = {
  community: ["join", "leave", "invite", "rsvp", "report", "moderate"],
  "gh-chat": ["send", "reply", "react", "schedule", "archive", "report"],
  connections: ["request", "accept", "withdraw", "remove", "block", "unblock", "follow", "unfollow"],
  matches: ["like", "pass", "respond", "refresh", "report", "block"],
  marketplace: ["list", "edit_listing", "offer", "accept_offer", "checkout", "follow_seller", "ask_question", "open_return"],
  orders: ["pay", "cancel", "confirm_delivery", "review", "track", "recover_checkout"],
  wallet: ["view_statement", "refresh_balance", "export_statement", "request_withdrawal"],
  ghc: ["send", "request", "claim_request", "cancel_request", "view_ledger"],
  "pi-payments": ["create_intent", "approve", "complete", "recover", "view_payment"],
  rewards: ["claim", "redeem", "view_history", "view_eligibility"],
  membership: ["subscribe", "renew", "view_benefits", "reconcile", "cancel_renewal"],
}

const SAFE_REFERENCE = /^[A-Za-z0-9][A-Za-z0-9:_-]{2,159}$/
const SAFE_CORRELATION = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/
const DECIMAL = /^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/

export function isActiveWorkflowModule(value: unknown): value is ActiveWorkflowModule {
  return typeof value === "string" && (ACTIVE_WORKFLOW_MODULES as readonly string[]).includes(value)
}

export function isSupportedWorkflowAction(module: unknown, action: unknown): boolean {
  return isActiveWorkflowModule(module) && typeof action === "string" && MODULE_ACTIONS[module].includes(action)
}

export function supportedWorkflowActions(module: ActiveWorkflowModule): readonly string[] {
  return MODULE_ACTIONS[module]
}

export function normalizeWorkflowReference(value: unknown): string | null {
  if (typeof value !== "string") return null
  const candidate = value.trim()
  return SAFE_REFERENCE.test(candidate) ? candidate : null
}

export function normalizeWorkflowCorrelationId(value: unknown): string | null {
  if (typeof value !== "string") return null
  const candidate = value.trim()
  return SAFE_CORRELATION.test(candidate) ? candidate : null
}

export function normalizeWorkflowAsset(value: unknown): WorkflowAsset | null {
  if (typeof value !== "string") return null
  const asset = value.trim().toUpperCase()
  return asset === "GHC" || asset === "PI" ? asset : null
}

/**
 * Keep monetary values as decimal strings at boundaries. No JS float math,
 * exchange-rate inference, or cross-asset conversion is performed here.
 */
export function normalizeWorkflowAmount(value: unknown): string | null {
  if (typeof value !== "string") return null
  const candidate = value.trim()
  if (candidate.length > 32 || !DECIMAL.test(candidate)) return null
  const [whole, fraction = ""] = candidate.split(".")
  const normalizedFraction = fraction.replace(/0+$/, "")
  return normalizedFraction ? `${whole}.${normalizedFraction}` : whole
}

export function areSameWorkflowAsset(left: unknown, right: unknown): boolean {
  const a = normalizeWorkflowAsset(left)
  const b = normalizeWorkflowAsset(right)
  return a !== null && b !== null && a === b
}

export function canGroupFinancialOperations(assets: readonly unknown[]): boolean {
  if (assets.length < 1 || assets.length > 20) return false
  const normalized = assets.map(normalizeWorkflowAsset)
  return normalized.every((asset): asset is WorkflowAsset => asset !== null) && normalized.every((asset) => asset === normalized[0])
}

export type WorkflowRetryInput = {
  state: unknown
  attempts: unknown
  maxAttempts?: number
  hasStableIdempotencyKey: boolean
}

export function workflowRetryDecision(input: WorkflowRetryInput): { allowed: boolean; reason: "retryable_failure" | "attempt_limit" | "idempotency_required" | "not_retryable" } {
  const state = typeof input.state === "string" ? input.state.trim().toLowerCase() : ""
  const attempts = Number.isSafeInteger(input.attempts) && Number(input.attempts) >= 0 ? Number(input.attempts) : Number.POSITIVE_INFINITY
  const maxAttempts = Number.isSafeInteger(input.maxAttempts) && Number(input.maxAttempts) > 0
    ? Math.min(10, Number(input.maxAttempts))
    : 3
  const retryable = ["network_error", "temporarily_unavailable", "rate_limited", "offline", "timeout"].includes(state)
  if (!retryable) return { allowed: false, reason: "not_retryable" }
  if (!input.hasStableIdempotencyKey) return { allowed: false, reason: "idempotency_required" }
  if (attempts >= maxAttempts) return { allowed: false, reason: "attempt_limit" }
  return { allowed: true, reason: "retryable_failure" }
}

export type WorkflowEvidenceInput = {
  serverConfirmed?: boolean
  serverRejected?: boolean
  ambiguous?: boolean
  requestInFlight?: boolean
  offline?: boolean
  retryableFailure?: boolean
  hasStableIdempotencyKey?: boolean
}

/** Server evidence always outranks optimistic UI and local transport state. */
export function resolveWorkflowSyncState(input: WorkflowEvidenceInput): WorkflowSyncState {
  if (input.serverConfirmed === true) return "confirmed"
  if (input.serverRejected === true || input.ambiguous === true) return "attention"
  if (input.requestInFlight === true) return "pending"
  if (input.retryableFailure === true) return input.hasStableIdempotencyKey === true ? "retryable" : "attention"
  if (input.offline === true) return "offline"
  return "unknown"
}

export type WorkflowHandoffInput = {
  fromModule: unknown
  fromAction: unknown
  toModule: unknown
  toAction: unknown
  actorId: unknown
  targetActorId: unknown
  resourceId: unknown
  idempotencyKey: unknown
  asset?: unknown
  relatedAsset?: unknown
}

export type WorkflowHandoff = {
  fromModule: ActiveWorkflowModule
  fromAction: string
  toModule: ActiveWorkflowModule
  toAction: string
  actorId: string
  targetActorId: string
  resourceId: string
  idempotencyKey: string
  asset: WorkflowAsset | null
}

/**
 * Validate a cross-module handoff before presenting or queueing it. This is
 * not authorization: every destination must still re-authenticate and
 * re-check ownership, membership, payment and state on the server.
 */
export function normalizeWorkflowHandoff(input: WorkflowHandoffInput): WorkflowHandoff | null {
  const fromModule = input.fromModule
  const fromAction = input.fromAction
  const toModule = input.toModule
  const toAction = input.toAction
  if (!isActiveWorkflowModule(fromModule) || typeof fromAction !== "string" || !isSupportedWorkflowAction(fromModule, fromAction)) return null
  if (!isActiveWorkflowModule(toModule) || typeof toAction !== "string" || !isSupportedWorkflowAction(toModule, toAction)) return null
  const actorId = normalizeWorkflowReference(input.actorId)
  const targetActorId = normalizeWorkflowReference(input.targetActorId)
  const resourceId = normalizeWorkflowReference(input.resourceId)
  const idempotencyKey = normalizeWorkflowCorrelationId(input.idempotencyKey)
  if (!actorId || !targetActorId || !resourceId || !idempotencyKey || actorId === targetActorId) return null
  const asset = input.asset === undefined ? null : normalizeWorkflowAsset(input.asset)
  if (input.asset !== undefined && asset === null) return null
  if (input.relatedAsset !== undefined && !areSameWorkflowAsset(asset, input.relatedAsset)) return null
  return {
    fromModule,
    fromAction,
    toModule,
    toAction,
    actorId,
    targetActorId,
    resourceId,
    idempotencyKey,
    asset,
  }
}

/** Safe human-facing status labels; never turn unknown state into success. */
export function workflowSyncLabel(state: WorkflowSyncState): string {
  const labels: Record<WorkflowSyncState, string> = {
    idle: "Not started",
    pending: "Awaiting confirmation",
    confirmed: "Confirmed by GreenHaven",
    retryable: "Not confirmed — retry available",
    attention: "Needs attention",
    offline: "Offline — not yet synchronized",
    unknown: "Status unavailable",
  }
  return labels[state]
}
