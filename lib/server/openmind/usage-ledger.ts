import "server-only"
import { supabaseRpc } from "@/lib/server/supabase/rest-client"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"

export type OpenMindUsageSummary = { period_start: string; requests_used: number; requests_limit: number; tokens_used: number; tokens_reserved: number; tokens_limit: number }
type RpcObject = Record<string, unknown>
const validObject = (value: unknown): value is RpcObject => Boolean(value && typeof value === "object" && !Array.isArray(value))

async function rpc(name: string, args: Record<string, unknown>): Promise<RpcObject | null> {
  const result = await supabaseRpc<unknown>(name, args, { timeoutMs: 8000 })
  if (!result.ok) return null
  const value = Array.isArray(result.data) ? result.data[0] : result.data
  return validObject(value) ? value : null
}

export async function getOpenMindUsageSummary(userId: string): Promise<OpenMindUsageSummary | null> {
  if (!await hasPremiumServiceEntitlement(userId, "openmind_ai_assistant")) return null
  const value = await rpc("gh_openmind_ai_usage_summary", { p_user_id: userId })
  if (!value || typeof value.period_start !== "string") return null
  const fields = ["requests_used", "requests_limit", "tokens_used", "tokens_reserved", "tokens_limit"] as const
  if (fields.some((key) => !Number.isSafeInteger(Number(value[key])) || Number(value[key]) < 0)) return null
  return { period_start: value.period_start, requests_used: Number(value.requests_used), requests_limit: Number(value.requests_limit), tokens_used: Number(value.tokens_used), tokens_reserved: Number(value.tokens_reserved), tokens_limit: Number(value.tokens_limit) }
}

/** Internal generation adapters must reserve before provider invocation. Not exposed to clients. */
export async function reserveOpenMindUsage(input: { userId: string; idempotencyKey: string; reservedTokens: number }) {
  if (!await hasPremiumServiceEntitlement(input.userId, "openmind_ai_assistant")) return { ok: false as const, reason: "premium_required" }
  if (!Number.isSafeInteger(input.reservedTokens) || input.reservedTokens < 1 || input.reservedTokens > 12000 || !/^[A-Za-z0-9:_-]{12,128}$/.test(input.idempotencyKey)) return { ok: false as const, reason: "invalid_reservation" }
  const result = await rpc("gh_openmind_ai_reserve_usage", { p_user_id: input.userId, p_idempotency_key: input.idempotencyKey, p_reserved_tokens: input.reservedTokens })
  if (!result) return { ok: false as const, reason: "usage_ledger_unavailable" }
  return result.ok === true ? { ok: true as const, reservationId: String(result.reservation_id || ""), status: String(result.status || "reserved"), replayed: result.replayed === true } : { ok: false as const, reason: String(result.reason || "reservation_denied") }
}

export async function settleOpenMindUsage(input: { userId: string; reservationId: string; actualTokens: number; modelKey: string; providerRequestId: string }) {
  if (!/^[0-9a-f-]{36}$/i.test(input.reservationId) || !Number.isSafeInteger(input.actualTokens) || input.actualTokens < 0 || input.actualTokens > 12000 || !input.modelKey || input.modelKey.length > 100 || !input.providerRequestId || input.providerRequestId.length > 160) return { ok: false as const, reason: "invalid_settlement" }
  const result = await rpc("gh_openmind_ai_settle_usage", { p_user_id: input.userId, p_reservation_id: input.reservationId, p_actual_tokens: input.actualTokens, p_model_key: input.modelKey, p_provider_request_id: input.providerRequestId })
  return result?.ok === true ? { ok: true as const, replayed: result.replayed === true } : { ok: false as const, reason: String(result?.reason || "usage_ledger_unavailable") }
}

export async function releaseOpenMindUsage(input: { userId: string; reservationId: string }) {
  if (!/^[0-9a-f-]{36}$/i.test(input.reservationId)) return { ok: false as const, reason: "invalid_reservation" }
  const result = await rpc("gh_openmind_ai_release_usage", { p_user_id: input.userId, p_reservation_id: input.reservationId })
  return result?.ok === true ? { ok: true as const, status: String(result.status || "released") } : { ok: false as const, reason: String(result?.reason || "usage_ledger_unavailable") }
}
