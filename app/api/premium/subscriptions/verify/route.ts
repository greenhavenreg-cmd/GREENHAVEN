import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { supabaseRest } from "@/lib/server/supabase/rest-client"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const SERVICE_ID = "631"
const CONTRACT = "CCUF75B6W3HRJTJD6O7OXNI72HGJ7DERZ5MUNOMFMSK23ME5GUIKPFYV"
const TRIAL_SECS = 86400
const ENTITLEMENTS = ["marketplace_pro_dashboard", "marketplace_bulk_tools", "marketplace_inventory_intelligence", "curation_studio", "curation_collections", "curation_analytics", "creator_analytics", "creator_content_export", "research_report_export", "openmind_ai_assistant", "productivity_workspace"]

type HorizonTransaction = { successful?: boolean; source_account?: string; created_at?: string }
type HorizonOperation = Record<string, unknown>

function containsExact(value: unknown, target: string): boolean {
  if (value === target || value === Number(target)) return true
  if (Array.isArray(value)) return value.some((item) => containsExact(item, target))
  if (value && typeof value === "object") return Object.values(value as Record<string, unknown>).some((item) => containsExact(item, target))
  return false
}
function hasFunction(value: unknown, name: string): boolean {
  if (value === name) return true
  if (Array.isArray(value)) return value.some((item) => hasFunction(item, name))
  if (value && typeof value === "object") return Object.entries(value as Record<string, unknown>).some(([key, item]) => key === "function" && item === name || hasFunction(item, name))
  return false
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store" } })
  const limited = await enforceUserMutationRateLimit(auth.userId, "premium/subscriptions/verify:POST", 8, 60_000, { failClosed: true })
  if (limited) return limited
  const parsed = await readBoundedJson(request, 8 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 })
  const body = parsed.value as Record<string, unknown>
  const txHash = typeof body.txHash === "string" ? body.txHash.trim() : ""
  const walletAddress = typeof body.walletAddress === "string" ? body.walletAddress.trim() : ""
  if (!/^[a-fA-F0-9]{64}$/.test(txHash) || !/^G[A-Z2-7]{55}$/.test(walletAddress)) return NextResponse.json({ ok: false, error: "INVALID_SUBSCRIPTION_REFERENCE" }, { status: 400 })

  const existingQuery = new URLSearchParams({ select: "id,user_id,provider_service_id", provider: "eq.pi_subscription_v1", provider_payment_id: `eq.${txHash}`, limit: "1" })
  const existing = await supabaseRest<Array<{ id: string; user_id: string; provider_service_id: string }>>(`premium_service_subscriptions?${existingQuery}`, { timeoutMs: 8000, maxResponseBytes: 16 * 1024 })
  if (!existing.ok) return NextResponse.json({ ok: false, error: "SUBSCRIPTION_STORE_UNAVAILABLE", message: "Subscription verification storage is unavailable. No access was granted." }, { status: 503 })
  if (existing.data?.length) {
    if (existing.data[0].user_id !== auth.userId || existing.data[0].provider_service_id !== SERVICE_ID) return NextResponse.json({ ok: false, error: "TRANSACTION_ALREADY_CLAIMED" }, { status: 409 })
    return NextResponse.json({ ok: true, idempotent: true }, { headers: { "Cache-Control": "no-store" } })
  }

  const base = "https://api.testnet.minepi.com"
  const [txResponse, opsResponse] = await Promise.all([
    fetch(`${base}/transactions/${txHash}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) }),
    fetch(`${base}/transactions/${txHash}/operations?limit=20`, { cache: "no-store", signal: AbortSignal.timeout(10_000) }),
  ]).catch(() => [null, null] as const)
  if (!txResponse?.ok || !opsResponse?.ok) return NextResponse.json({ ok: false, error: "PI_TESTNET_UNAVAILABLE", message: "Pi Testnet could not verify this transaction. Retry verification later." }, { status: 503 })
  const tx = await txResponse.json().catch(() => null) as HorizonTransaction | null
  const operationsPayload = await opsResponse.json().catch(() => null) as { _embedded?: { records?: HorizonOperation[] } } | null
  const operations = operationsPayload?._embedded?.records || []
  const invoke = operations.find((operation) => String(operation.type || "") === "invoke_host_function")
  if (!tx?.successful || tx.source_account !== walletAddress || !invoke) return NextResponse.json({ ok: false, error: "SUBSCRIPTION_TRANSACTION_NOT_VALID", message: "The confirmed transaction does not prove this wallet subscribed to GreenHaven Premium." }, { status: 400 })
  const serialized = JSON.stringify(invoke)
  if (!serialized.includes(CONTRACT) || !hasFunction(invoke, "subscribe") || !containsExact(invoke, SERVICE_ID)) return NextResponse.json({ ok: false, error: "SUBSCRIPTION_CALL_MISMATCH", message: "The transaction is not a verified subscribe call for GreenHaven service 631." }, { status: 400 })
  const created = Date.parse(String(tx.created_at || ""))
  if (!Number.isFinite(created) || created > Date.now() + 5 * 60_000 || created < Date.now() - 15 * 60_000) return NextResponse.json({ ok: false, error: "SUBSCRIPTION_TRANSACTION_TIME_INVALID" }, { status: 400 })
  const trialEnd = new Date(created + TRIAL_SECS * 1000).toISOString()
  const periodEnd = trialEnd // No paid month is granted until the merchant processes and verifies the first renewal.
  const row = {
    user_id: auth.userId,
    service_key: "greenhaven_premium",
    provider: "pi_subscription_v1",
    provider_service_id: SERVICE_ID,
    provider_payment_id: txHash,
    status: "trialing",
    current_period_start: new Date(created).toISOString(),
    current_period_end: periodEnd,
    trial_end: trialEnd,
    wallet_address: walletAddress,
    entitlement_keys: ENTITLEMENTS,
    verified_at: new Date().toISOString(),
  }
  const inserted = await supabaseRest("premium_service_subscriptions", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(row), timeoutMs: 10_000, maxResponseBytes: 32 * 1024 })
  if (!inserted.ok) return NextResponse.json({ ok: false, error: "SUBSCRIPTION_RECORD_FAILED", message: "Pi transaction is confirmed but the Premium record could not be saved. Retry verification; do not subscribe again." }, { status: 503 })
  return NextResponse.json({ ok: true, serviceId: SERVICE_ID, status: "trialing", trialEnd, periodEnd }, { headers: { "Cache-Control": "no-store" } })
}
