/**
 * RUN524 — pure planning for the "Funds received" banner (no DOM, no network; unit tested).
 */
import { firstNameOf, type SuccessMomentInput } from "./success-moment.ts"

export type EconomyNotificationRow = {
  id?: unknown
  eventType?: unknown
  createdAt?: unknown
  metadata?: Record<string, unknown> | null
}

/** Only notifications created this recently are celebrated; older unread items are left to the bell. */
export const FRESH_MS = 2 * 60 * 60 * 1000
const MAX_AMOUNT = 1_000_000_000

type Currency = "GHC" | "PI"

function currencyOf(raw: unknown): Currency | null {
  const c = String(raw ?? "").trim().toUpperCase()
  if (c === "GHC") return "GHC"
  if (c === "PI" || c === "\u03c0") return "PI"
  return null
}

type Received = { id: string; amount: number; currency: Currency; from: string }

function asReceived(row: EconomyNotificationRow, now: number): Received | null {
  const id = typeof row.id === "string" ? row.id.trim() : ""
  if (!id) return null
  const eventType = String(row.eventType ?? "")
  const meta = row.metadata && typeof row.metadata === "object" ? row.metadata : {}
  // Server-created "received" events only. Pi is accepted the moment the server starts recording it.
  if (!/_RECEIVED$/.test(eventType)) return null
  if (meta.role !== undefined && meta.role !== "received") return null
  const currency = currencyOf(meta.currency ?? (eventType.startsWith("GHC_") ? "GHC" : eventType.startsWith("PI_") ? "PI" : ""))
  if (!currency) return null
  const amount = typeof meta.amount === "number" ? meta.amount : Number(meta.amount)
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) return null
  const createdAt = Number(row.createdAt)
  if (!Number.isFinite(createdAt) || now - createdAt > FRESH_MS || createdAt - now > 5 * 60 * 1000) return null
  const from = firstNameOf(meta.counterpartyName)
  return { id, amount, currency, from }
}

const DECIMALS: Record<Currency, number> = { GHC: 2, PI: 4 }

/**
 * Decide what to show. `seed` is true on the very first run for an account in this browser: every
 * existing id is marked seen and nothing is celebrated, so history is never replayed.
 */
export function planIncomingFundsMoments(
  rows: EconomyNotificationRow[],
  seen: ReadonlySet<string>,
  now: number,
  seed: boolean,
): { moments: SuccessMomentInput[]; markSeen: string[] } {
  const ids = rows.map((r) => (typeof r.id === "string" ? r.id.trim() : "")).filter(Boolean)
  if (seed) return { moments: [], markSeen: ids }

  const fresh: Received[] = []
  for (const row of rows) {
    const r = asReceived(row, now)
    if (r && !seen.has(r.id)) fresh.push(r)
  }
  const markSeen = ids.filter((id) => !seen.has(id))
  if (!fresh.length) return { moments: [], markSeen }

  const byCurrency = new Map<Currency, Received[]>()
  for (const r of fresh) byCurrency.set(r.currency, [...(byCurrency.get(r.currency) ?? []), r])

  const moments: SuccessMomentInput[] = []
  for (const [currency, items] of byCurrency) {
    const total = items.reduce((sum, r) => sum + r.amount, 0)
    const single = items.length === 1
    moments.push({
      kind: "received",
      key: `received:${items[0].id}:${items.length}`,
      eyebrow: single ? "Funds received" : `${items.length} transfers received`,
      amountValue: total,
      amountUnit: currency === "PI" ? "\u03c0" : "GHC",
      amountDecimals: DECIMALS[currency],
      detail: single ? (items[0].from ? `From ${items[0].from}` : "Added to your wallet") : "Added to your wallet",
    })
  }
  return { moments: moments.slice(0, 2), markSeen }
}
