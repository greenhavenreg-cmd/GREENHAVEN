import { supabaseRest } from "@/lib/server/supabase/rest-client"

type Row = Record<string, unknown>
type ReadResult = { ok: true; rows: Row[] } | { ok: false; error: string }

function safeRows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter((row): row is Row => !!row && typeof row === "object" && !Array.isArray(row)) : []
}

async function readRows(path: string): Promise<ReadResult> {
  const result = await supabaseRest<unknown>(path, { timeoutMs: 12_000, maxResponseBytes: 1_500_000 })
  if (!result.ok) return { ok: false, error: result.error }
  return { ok: true, rows: safeRows(result.data) }
}

function q(value: string): string { return encodeURIComponent(value) }
function amount(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null
  const n = Number(value)
  return Number.isFinite(n) ? String(value) : null
}

/** Read-only, account-scoped normalized financial activity. No cross-asset arithmetic. */
export async function getFinancialStatement(userId: string, limit = 50) {
  const id = String(userId || "").trim()
  if (!id || id.length > 160) return { ok: false as const, error: "INVALID_ACCOUNT" }
  const bounded = Math.min(100, Math.max(1, Math.floor(limit)))
  const suffix = `&order=created_at.desc&limit=${bounded}`
  const requests = await Promise.allSettled([
    readRows(`ghc_transactions?select=id,kind,amount,status,reason,source_event,reference_id,request_id,created_at,posted_at&user_id=eq.${q(id)}${suffix}`),
    readRows(`gh_earnings_ledger_entries?select=id,entry_type,source_kind,amount_atomic,status,unique_ref,source_table,source_id,related_entry_id,reason,created_at&user_id=eq.${q(id)}${suffix}`),
    readRows(`ghc_referral_rewards?select=id,reward_ghc,charged_ghc,status,ledger_reference_id,created_at,posted_at&referrer_user_id=eq.${q(id)}${suffix}`),
    readRows(`ghc_curation_reward_claims?select=id,post_id,status,calculated_amount,credited_amount,reason,created_at&user_id=eq.${q(id)}${suffix}`),
    readRows(`gh_marketplace_order_proceeds?select=order_id,currency,gross_amount,commission_bps,platform_commission,seller_net,created_at&seller_id=eq.${q(id)}${suffix}`),
    readRows(`gh_seller_payout_requests?select=id,currency,amount,status,payout_reference,created_at,updated_at,paid_at&seller_id=eq.${q(id)}${suffix}`),
  ] as const)
  const names = ["ghcLedger", "piEarningsLedger", "referralRewards", "curationRewards", "sellerProceeds", "sellerPayouts"] as const
  const sources: Record<string, { status: "available" | "unavailable"; count?: number; error?: string }> = {}
  const collections: Record<string, Row[]> = {}
  requests.forEach((settled, index) => {
    const name = names[index]
    const result = settled.status === "fulfilled" ? settled.value : { ok: false as const, error: "SOURCE_UNAVAILABLE" }
    if (result.ok) { collections[name] = result.rows; sources[name] = { status: "available", count: result.rows.length } }
    else { collections[name] = []; sources[name] = { status: "unavailable", error: result.error.slice(0, 64) } }
  })

  const entries: Array<Record<string, unknown>> = []
  for (const row of collections.ghcLedger) {
    const event = `${row.source_event || ""} ${row.reason || ""}`.toLowerCase()
    const family = event.includes("listing") ? "listing_fee" : event.includes("fee") ? "transaction_fee" : "wallet"
    entries.push({ id: `ghc:${row.id}`, asset: "GHC", family, type: row.kind, amount: amount(row.amount), status: row.status, reference: row.reference_id || row.request_id || null, description: row.reason || row.source_event || "GHC wallet activity", createdAt: row.created_at, source: "ghc_transactions" })
  }
  for (const row of collections.piEarningsLedger) {
    const label = `${row.source_kind || ""} ${row.source_table || ""} ${row.reason || ""}`.toLowerCase()
    const family = label.includes("listing") ? "listing_fee" : label.includes("fee") ? "transaction_fee" : row.source_kind === "creator_earning" ? "creator_earning" : "earnings"
    entries.push({ id: `pi:${row.id}`, asset: "PI", family, type: row.entry_type, amountAtomic: amount(row.amount_atomic), status: row.status, reference: row.unique_ref, description: row.reason || row.source_kind || "PI earnings activity", createdAt: row.created_at, source: "gh_earnings_ledger_entries" })
  }
  for (const row of collections.referralRewards) entries.push({ id: `ref:${row.id}`, asset: "GHC", family: "referral", type: "referral_reward", amount: amount(row.reward_ghc), status: row.status, reference: row.ledger_reference_id || row.id, description: "Referral reward", createdAt: row.created_at, source: "ghc_referral_rewards" })
  for (const row of collections.curationRewards) entries.push({ id: `curation:${row.id}`, asset: "GHC", family: "curation", type: "curation_reward", amount: amount(row.credited_amount), status: row.status, reference: row.post_id, description: row.reason || "Curation reward", createdAt: row.created_at, source: "ghc_curation_reward_claims" })
  for (const row of collections.sellerProceeds) entries.push({ id: `proceeds:${row.order_id}`, asset: String(row.currency || "").toUpperCase(), family: "marketplace", type: "seller_proceeds", amount: amount(row.seller_net), grossAmount: amount(row.gross_amount), platformFee: amount(row.platform_commission), status: "earned", reference: row.order_id, description: `Marketplace sale · ${Number(row.commission_bps || 0) / 100}% platform commission`, createdAt: row.created_at, source: "gh_marketplace_order_proceeds" })
  for (const row of collections.sellerPayouts) entries.push({ id: `payout:${row.id}`, asset: String(row.currency || "").toUpperCase(), family: "marketplace", type: "seller_payout", amount: amount(row.amount), status: row.status, reference: row.payout_reference || row.id, description: "Seller payout request", createdAt: row.created_at, source: "gh_seller_payout_requests" })

  entries.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
  const unavailable = Object.values(sources).filter((source) => source.status === "unavailable").length
  return {
    ok: true as const,
    accountScoped: true,
    readOnly: true,
    generatedAt: new Date().toISOString(),
    assets: { GHC: "GHC ledger units", PI: "PI atomic units (1 PI = 10,000,000 atomic units)" },
    entries: entries.slice(0, bounded * names.length),
    sources,
    completeness: unavailable === 0 ? "complete" : unavailable === names.length ? "unavailable" : "partial",
    unavailableSources: unavailable,
    policy: "GHC and PI are separate assets. Values are not added or converted. Ledger and settlement services remain authoritative.",
  }
}

/**
 * Read-only reconciliation indicators. These are exception signals, not ledger repairs.
 * A mismatch is surfaced for an operator; no balance, reward, order or payout is mutated.
 */
export type EconomicReconciliationSnapshot = {
  ok: true
  generatedAt: string
  mode: "read_only_diagnostics"
  sourceHealth: Record<string, string>
  checks: {
    completedVerifiedOrdersMissingProceeds: number
    completedVerifiedOrderProceedsMismatch: number
    duplicatePayoutAllocations: number
    postedReferralRewardsMissingLedgerReference: number
    creditedCurationRewardsMissingLedgerLink: number
    listingFeeTransactionsPendingOrFailed: number
  }
  sampleLimits: { perSource: number; mayBeTruncated: boolean }
  completeness: "complete" | "unavailable" | "partial"
  actionPolicy: string
}

export async function getEconomicReconciliationSnapshot(): Promise<EconomicReconciliationSnapshot> {
  const reads = await Promise.allSettled([
    readRows("gh_marketplace_orders?select=id,seller_id,currency,total_amount,status,payment_status&status=eq.completed&payment_status=eq.verified&limit=1000"),
    readRows("gh_marketplace_order_proceeds?select=order_id,seller_id,currency,gross_amount,platform_commission,seller_net&limit=1000"),
    readRows("gh_seller_payout_allocations?select=order_id,payout_request_id,amount,currency&limit=1000"),
    readRows("ghc_referral_rewards?select=id,status,ledger_reference_id&status=in.(posted,reversed,blocked)&limit=1000"),
    readRows("ghc_curation_reward_claims?select=id,status,credited_amount,ledger_transaction_id&status=eq.credited&limit=1000"),
    readRows("ghc_transactions?select=id,kind,status,source_event,reference_id&or=(source_event.ilike.*listing*,reason.ilike.*listing*)&limit=1000"),
  ] as const)
  const labels = ["completedVerifiedOrders", "sellerProceeds", "sellerPayoutAllocations", "referralRewards", "curationRewards", "listingFeeTransactions"]
  const rows: Record<string, Row[]> = {}
  const sourceHealth: Record<string, string> = {}
  reads.forEach((item, index) => {
    const label = labels[index]
    const result = item.status === "fulfilled" ? item.value : { ok: false as const, error: "SOURCE_UNAVAILABLE" }
    sourceHealth[label] = result.ok ? "available" : "unavailable"
    rows[label] = result.ok ? result.rows : []
  })
  const proceedsByOrder = new Map(rows.sellerProceeds.map((row) => [String(row.order_id), row]))
  const allocationsByOrder = new Map(rows.sellerPayoutAllocations.map((row) => [String(row.order_id), row]))
  const missingProceeds = rows.completedVerifiedOrders.filter((order) => !proceedsByOrder.has(String(order.id))).length
  const proceedsMismatches = rows.completedVerifiedOrders.filter((order) => {
    const proceeds = proceedsByOrder.get(String(order.id))
    if (!proceeds) return false
    return String(proceeds.seller_id) !== String(order.seller_id)
      || String(proceeds.currency).toUpperCase() !== String(order.currency).toUpperCase()
      || Math.abs(Number(proceeds.gross_amount) - Number(order.total_amount)) > 0.00000001
      || Math.abs(Number(proceeds.platform_commission) + Number(proceeds.seller_net) - Number(proceeds.gross_amount)) > 0.00000001
  }).length
  const duplicateAllocations = rows.sellerPayoutAllocations.length - allocationsByOrder.size
  const postedReferralWithoutReference = rows.referralRewards.filter((row) => row.status === "posted" && !String(row.ledger_reference_id || "").trim()).length
  const creditedCurationWithoutLedgerLink = rows.curationRewards.filter((row) => Number(row.credited_amount || 0) > 0 && !String(row.ledger_transaction_id || "").trim()).length
  const listingFeeFailedOrPending = rows.listingFeeTransactions.filter((row) => ["failed", "pending"].includes(String(row.status))).length
  const unavailable = Object.values(sourceHealth).filter((status) => status !== "available").length
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    mode: "read_only_diagnostics",
    sourceHealth,
    checks: {
      completedVerifiedOrdersMissingProceeds: missingProceeds,
      completedVerifiedOrderProceedsMismatch: proceedsMismatches,
      duplicatePayoutAllocations: duplicateAllocations,
      postedReferralRewardsMissingLedgerReference: postedReferralWithoutReference,
      creditedCurationRewardsMissingLedgerLink: creditedCurationWithoutLedgerLink,
      listingFeeTransactionsPendingOrFailed: listingFeeFailedOrPending,
    },
    sampleLimits: { perSource: 1000, mayBeTruncated: Object.values(rows).some((items) => items.length === 1000) },
    completeness: unavailable === 0 ? "complete" : unavailable === labels.length ? "unavailable" : "partial",
    actionPolicy: "Diagnostics only. No automatic credits, debits, refunds, fee changes, payout execution or ledger repairs are performed.",
  }
}
