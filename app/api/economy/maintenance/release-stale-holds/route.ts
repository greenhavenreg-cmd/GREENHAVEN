/**
 * GET|POST /api/economy/maintenance/release-stale-holds[?dryRun=1]
 *
 * Scheduled by Vercel Cron (see vercel.json). Returns Pi earnings reservations and GHC withdrawal
 * locks that are older than 24h to Available, but only where no provider activity is possible
 * (see supabase/migrations/20261112100001_financial_stale_hold_reaper.sql). Anything that may have
 * reached Pi (processing / uncertain / provider evidence) is reported, never released.
 *
 * Auth: Authorization: Bearer <CRON_SECRET>. Disabled (503) when CRON_SECRET is not configured.
 */
import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { readGhcServerEnv } from "@/lib/server/economy/env"
import { isMainnetDeployment } from "@/lib/server/economy/pi-only-commerce"
import { rpcClaimPending } from "@/lib/server/economy/db"
import { supabaseRest } from "@/lib/server/supabase/rest-client"
import { enqueueA2uReview } from "@/lib/server/payments/a2u-orchestration"
import { getPiA2uPayment } from "@/lib/server/payments/pi-platform-a2u"
import { boundedString, isJsonRecord, jsonRecordArray, safeAtomicInteger, type JsonRecord } from "@/lib/server/economy/stale-hold-contract"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" }
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

function authorized(request: Request) {
  const secret = String(process.env.CRON_SECRET || "")
  if (secret.length < 16) return "unconfigured" as const
  const supplied = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")
  const a = Buffer.from(secret, "utf8")
  const b = Buffer.from(supplied, "utf8")
  return a.length === b.length && timingSafeEqual(a, b) ? ("ok" as const) : ("denied" as const)
}


async function rpcService(env: { supabaseUrl: string; supabaseServiceRoleKey: string }, name: string, body: Record<string, unknown>) {
  const r = await fetch(`${env.supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: env.supabaseServiceRoleKey, authorization: `Bearer ${env.supabaseServiceRoleKey}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  })
  const data: unknown = await r.json().catch(() => null)
  return r.ok && isJsonRecord(data) ? data : null
}

/** RUN570: only never-started payouts may be auto-released; any attempted payout without a bound provider ID requires review. */
async function resolveStalePayouts(env: { supabaseUrl: string; supabaseServiceRoleKey: string }, dryRun: boolean) {
  const out = { released: 0, providerReleased: 0, queuedForReview: 0, failed: 0, unavailable: false }
  const res = await rpcService(env, "gh_pi_earnings_payout_auto_resolve_stale", { p_user_id: null, p_max_age_hours: 6, p_dry_run: dryRun, p_limit: 100 })
  if (!res || res.ok !== true) return { ...out, unavailable: true }
  const released = jsonRecordArray(res.released)
  const failed = jsonRecordArray(res.failed)
  const needsOperatorReview = jsonRecordArray(res.needsOperatorReview)
  const needsProviderCheck = jsonRecordArray(res.needsProviderCheck)
  out.released = released.length
  out.failed = failed.length
  if (dryRun) {
    out.queuedForReview = needsOperatorReview.length + needsProviderCheck.length
    return out
  }
  for (const item of needsOperatorReview.slice(0, 25)) {
    const requestId = boundedString(item.requestId, 128)
    const userId = boundedString(item.userId, 128)
    if (!requestId || !userId) { out.failed += 1; continue }
    const amountAtomic = safeAtomicInteger(item.grossAtomic)
    const attempts = safeAtomicInteger(item.executionAttempts) ?? 0
    const q = await enqueueA2uReview({
      sourceKind: "other", sourceRequestId: requestId, userId,
      reasonCode: "STALE_PAYOUT_WITHOUT_PROVIDER_ID_REQUIRES_REVIEW",
      ...(amountAtomic === undefined ? {} : { amountAtomic }),
      detail: `stale_status=${(boundedString(item.status, 20) || "unknown")};execution_attempts=${attempts};provider_id_missing=true`,
    }).catch(() => ({ ok: false as const }))
    if (q.ok) out.queuedForReview += 1; else out.failed += 1
  }
  for (const item of needsProviderCheck.slice(0, 25)) {
    const requestId = boundedString(item.requestId, 128)
    const userId = boundedString(item.userId, 128)
    const providerPaymentId = boundedString(item.providerPaymentId, 256)
    if (!requestId || !userId || !providerPaymentId) { out.failed += 1; continue }
    try {
      const payment = await getPiA2uPayment(providerPaymentId)
      const txid = String(payment.transaction?.txid || "")
      const cancelled = payment.status?.cancelled === true
      const userCancelled = payment.status?.user_cancelled === true
      if ((cancelled || userCancelled) && !txid && payment.identifier === providerPaymentId) {
        const rel = await rpcService(env, "gh_pi_earnings_payout_release_verified_failure", {
          p_request_id: requestId, p_provider_payment_id: providerPaymentId, p_network: "Pi Testnet",
          p_cancelled: cancelled, p_user_cancelled: userCancelled, p_has_transaction: false,
          p_failure_code: "AUTO_RECONCILED_PROVIDER_CANCELLED",
          p_receipt: { identifier: payment.identifier, direction: payment.direction, network: payment.network, user_uid: payment.user_uid, amount: payment.amount, status: payment.status, transaction: payment.transaction, metadata: payment.metadata },
        })
        if (rel?.ok === true) { out.providerReleased += 1; continue }
        out.failed += 1
        continue
      }
      // Anything else (still incomplete, has a transaction, mismatch) is never released automatically.
      const q = await enqueueA2uReview({ sourceKind: "other", sourceRequestId: requestId, userId, reasonCode: "STALE_PAYOUT_REQUIRES_REVIEW", providerPaymentId, txid: txid || undefined, detail: `stale_status=${(boundedString(item.status, 20) || "unknown")};tx_present=${Boolean(txid)}` }).catch(() => ({ ok: false as const }))
      if (q.ok) out.queuedForReview += 1; else out.failed += 1
    } catch { out.failed += 1 }
  }
  return out
}

/** RUN520: settle matured (48h) daily-claim GHC holds without waiting for the user to open the wallet. The RPC re-checks the lock, review flag and idempotency. */
async function settleMaturedRewards(dryRun: boolean) {
  const out = { examined: 0, settled: 0, skipped: 0, unavailable: false }
  const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
  const params = new URLSearchParams({ select: "id,user_id,metadata", status: "eq.pending", source_event: "eq.DAILY_CLAIM_V12", amount: "gt.0", created_at: `lt.${cutoff}`, order: "created_at.asc", limit: "50" })
  const result = await supabaseRest<unknown>(`ghc_transactions?${params.toString()}`, { method: "GET", timeoutMs: 12_000, maxResponseBytes: 512 * 1024 })
  if (!result.ok || !Array.isArray(result.data)) return { ...out, unavailable: true }
  for (const row of jsonRecordArray(result.data)) {
    const md = isJsonRecord(row.metadata) ? row.metadata : {}
    if (md.reviewRequired === true || md.reviewRequired === "true") continue
    const userId = boundedString(row.user_id, 128) || ""; const holdId = boundedString(row.id, 128) || ""
    if (!userId || !holdId) continue
    out.examined += 1
    if (dryRun) continue
    const r = await rpcClaimPending(userId, holdId)
    if (r.ok && !r.alreadyClaimed) out.settled += 1
    else if (!r.ok) out.skipped += 1
  }
  return out
}

function isTestnetFinancialCleanupRuntime(): boolean {
  const network = String(process.env.PI_NETWORK || "").trim().toLowerCase()
  const vercelEnvironment = String(process.env.VERCEL_ENV || "").trim().toLowerCase()
  return network === "testnet" && vercelEnvironment !== "production"
}

async function handle(request: Request) {
  const auth = authorized(request)
  if (auth === "unconfigured") return reply({ ok: false, error: "CRON_SECRET_NOT_CONFIGURED" }, 503)
  if (auth === "denied") return reply({ ok: false, error: "UNAUTHORIZED" }, 401)

  // This endpoint can release reserved balances and settle rewards. Mainnet
  // automation stays closed until its outgoing-wallet and settlement approvals
  // are separately reviewed. Exit before reading privileged DB credentials or RPCs.
  if (isMainnetDeployment()) {
    return reply({ ok: true, skipped: true, reason: "MAINNET_FINANCIAL_EXECUTION_DISABLED", detail: "Mainnet stale-hold automation is disabled. No financial RPCs were called." })
  }

  const env = readGhcServerEnv()
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return reply({ ok: false, error: "DATABASE_NOT_CONFIGURED" }, 503)
  }

  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1"
  const testnetFinancialCleanupEnabled = isTestnetFinancialCleanupRuntime()
  let piReleased = 0
  let ghcReleased = 0
  let piHeld = 0
  let ghcHeld = 0
  let failed: unknown[] = []
  let held: { pi: unknown[]; ghc: unknown[] } = { pi: [], ghc: [] }
  let stalePayouts = { released: 0, providerReleased: 0, queuedForReview: 0, failed: 0, unavailable: false }

  try {
    if (testnetFinancialCleanupEnabled) {
      const supabaseBase = env.supabaseUrl.endsWith("/") ? env.supabaseUrl.slice(0, -1) : env.supabaseUrl
      const response = await fetch(`${supabaseBase}/rest/v1/rpc/gh_financial_release_stale_holds`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          apikey: env.supabaseServiceRoleKey,
          authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        },
        body: JSON.stringify({ p_max_age_hours: 24, p_dry_run: dryRun, p_limit: 200 }),
        signal: AbortSignal.timeout(30_000),
      })
      const rawData: unknown = await response.json().catch(() => null)
      const data: JsonRecord | null = isJsonRecord(rawData) ? rawData : null
      if (!response.ok || !data || data.ok !== true) {
        console.error("[stale-hold-reaper] testnet financial cleanup rpc failed", { status: response.status })
        return reply({ ok: false, error: "STALE_HOLD_RELEASE_FAILED" }, 502)
      }
      piReleased = Array.isArray(data.piReleased) ? data.piReleased.length : 0
      ghcReleased = Array.isArray(data.ghcReleased) ? data.ghcReleased.length : 0
      piHeld = Array.isArray(data.piHeldForReconciliation) ? data.piHeldForReconciliation.length : 0
      ghcHeld = Array.isArray(data.ghcHeldProcessing) ? data.ghcHeldProcessing.length : 0
      failed = Array.isArray(data.failed) ? data.failed : []
      held = {
        pi: Array.isArray(data.piHeldForReconciliation) ? data.piHeldForReconciliation : [],
        ghc: Array.isArray(data.ghcHeldProcessing) ? data.ghcHeldProcessing : [],
      }
      console.info("[stale-hold-reaper] testnet financial cleanup", { dryRun, piReleased, ghcReleased, piHeld, ghcHeld, failed: failed.length })
      if (failed.length) console.warn("[stale-hold-reaper] rows not released", failed)
      stalePayouts = await resolveStalePayouts(
        { supabaseUrl: env.supabaseUrl, supabaseServiceRoleKey: env.supabaseServiceRoleKey },
        dryRun,
      ).catch(() => ({ released: 0, providerReleased: 0, queuedForReview: 0, failed: 0, unavailable: true }))
    } else {
      // The financial hold-reaper RPC and Pi A2U cleanup are Testnet-only.
      // Mainnet withdrawals and Pi transfers remain disabled; do not call a
      // Testnet-only RPC and block the independent daily-claim settlement below.
      console.info("[stale-hold-reaper] Testnet-only financial cleanup skipped", {
        network: String(process.env.PI_NETWORK || "unknown").trim().toLowerCase(),
        vercelEnvironment: String(process.env.VERCEL_ENV || "unknown").trim().toLowerCase(),
      })
    }

    const maturedRewards = await settleMaturedRewards(dryRun).catch(() => ({ examined: 0, settled: 0, skipped: 0, unavailable: true }))
    console.info("[stale-hold-reaper] run520", { dryRun, financialCleanupSkipped: !testnetFinancialCleanupEnabled, stalePayouts, maturedRewards })
    return reply({
      ok: true,
      dryRun,
      piReleased,
      ghcReleased,
      piHeld,
      ghcHeld,
      failed,
      held,
      financialCleanupSkipped: !testnetFinancialCleanupEnabled,
      stalePayouts,
      maturedRewards,
    })
  } catch {
    return reply({ ok: false, error: "STALE_HOLD_RELEASE_UNAVAILABLE" }, 503)
  }
}

export const GET = handle
export const POST = handle
