"use client"

import { useCallback, useEffect, useState } from "react"
import { AlertCircle, CheckCircle2, Clock3, RefreshCw, Users, Wallet } from "lucide-react"

type Source<T> = { status: "available"; data: T } | { status: "unavailable"; error: string }
type Overview = {
  ok?: boolean
  completeness?: "complete" | "partial" | "unavailable"
  unavailableSources?: number
  sources?: {
    referral?: Source<{ invitedCount?: number; pendingRewardCount?: number; postedRewardCount?: number; blockedRewardCount?: number; pendingRewardGhc?: number; postedRewardGhc?: number; settlementEnabled?: boolean }>
    registrationBonus?: Source<{ claimed?: boolean; claimable?: boolean; amountPi?: number; totalTargetPi?: number; message?: string }>
    piEarnings?: Source<{ balances?: { available?: number; pending?: number; reserved?: number; paid?: number } }>
    piPayoutReadiness?: Source<{ eligible?: boolean; withdrawable?: number; fee?: number; reasons?: string[] }>
  }
  error?: string
}

function amount(value: unknown, suffix: string) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? `${value.toLocaleString(undefined, { maximumFractionDigits: 7 })} ${suffix}`
    : "Unavailable"
}

function SourceValue<T>({ source, children }: { source?: Source<T>; children: (data: T) => React.ReactNode }) {
  if (!source || source.status !== "available") return <span className="font-semibold text-amber-700 dark:text-amber-300">Unavailable</span>
  return <>{children(source.data)}</>
}

export function EconomicOverviewPanel() {
  const [data, setData] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/economy/overview?limit=20", { method: "GET", credentials: "same-origin", cache: "no-store", signal, headers: { Accept: "application/json" } })
      const payload = await response.json().catch(() => null) as Overview | null
      if (!response.ok || !payload?.ok) throw new Error(payload?.error || `OVERVIEW_HTTP_${response.status}`)
      setData(payload)
    } catch (cause) {
      if (signal.aborted) return
      setError(cause instanceof Error ? cause.message : "ECONOMY_OVERVIEW_UNAVAILABLE")
      setData(null)
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load, refreshKey])

  const sources = data?.sources
  const incomplete = data?.completeness !== "complete"
  return (
    <section className="mx-3 mt-3 rounded-[1.35rem] border border-border/60 bg-card p-4 shadow-sm" aria-label="Economic overview" aria-busy={loading}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-black text-foreground">Economic overview</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">Referral rewards, registration bonus and PI earnings. GHC and PI remain separate.</p>
        </div>
        <button type="button" onClick={() => setRefreshKey((v) => v + 1)} disabled={loading} aria-label="Refresh economic overview" className="gh-hit-44 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/60 text-muted-foreground disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></button>
      </div>
      {error ? <div role="alert" className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] text-amber-800 dark:text-amber-200"><AlertCircle size={14} className="mr-1 inline" /> Economic overview unavailable. Refresh to retry. ({error})</div> : null}
      {loading && !data ? <p className="mt-3 text-[11px] text-muted-foreground">Loading verified economic records…</p> : null}
      {data ? <>
        {incomplete ? <p role="status" className="mt-3 text-[10px] font-semibold text-amber-700 dark:text-amber-300"><AlertCircle size={12} className="mr-1 inline" />Some economic services are temporarily unavailable; unavailable records are not shown as zero.</p> : <p className="mt-3 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 size={12} className="mr-1 inline" />All economic sources responded.</p>}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <article className="rounded-2xl border border-border/60 bg-muted/20 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-muted-foreground"><Users size={13} /> Referrals</p>
            <SourceValue source={sources?.referral}>{(r) => <><p className="mt-2 text-[17px] font-black tabular-nums text-foreground">{r.invitedCount ?? 0} invited</p><p className="mt-1 text-[10px] text-muted-foreground">{r.pendingRewardCount ?? 0} pending · {r.postedRewardCount ?? 0} posted · {r.blockedRewardCount ?? 0} blocked/reversed</p><p className="mt-1 text-[10px] text-muted-foreground">Pending {amount(r.pendingRewardGhc, "GHC")} · Posted {amount(r.postedRewardGhc, "GHC")}</p></>}</SourceValue>
          </article>
          <article className="rounded-2xl border border-border/60 bg-muted/20 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-muted-foreground"><CheckCircle2 size={13} /> Registration bonus</p>
            <SourceValue source={sources?.registrationBonus}>{(b) => <><p className="mt-2 text-[14px] font-black text-foreground">{b.claimed ? "Already claimed" : b.claimable ? "Eligible to claim" : "Not currently claimable"}</p><p className="mt-1 text-[10px] text-muted-foreground">Campaign target: {amount(b.totalTargetPi, "PI")}</p>{b.message ? <p className="mt-1 text-[10px] text-muted-foreground">{b.message}</p> : null}</>}</SourceValue>
          </article>
          <article className="rounded-2xl border border-border/60 bg-muted/20 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-muted-foreground"><Wallet size={13} /> PI earnings</p>
            <SourceValue source={sources?.piEarnings}>{(e) => <><p className="mt-2 text-[12px] font-bold text-foreground">Available {amount(e.balances?.available, "PI")}</p><p className="mt-1 text-[10px] text-muted-foreground">Pending {amount(e.balances?.pending, "PI")} · Reserved {amount(e.balances?.reserved, "PI")} · Paid {amount(e.balances?.paid, "PI")}</p></>}</SourceValue>
          </article>
          <article className="rounded-2xl border border-border/60 bg-muted/20 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-muted-foreground"><Clock3 size={13} /> Payout readiness</p>
            <SourceValue source={sources?.piPayoutReadiness}>{(p) => <><p className="mt-2 text-[14px] font-black text-foreground">{p.eligible ? "Eligible" : "Not eligible yet"}</p><p className="mt-1 text-[10px] text-muted-foreground">Withdrawable {amount(p.withdrawable, "PI")} · Fee {amount(p.fee, "PI")}</p>{p.reasons?.length ? <p className="mt-1 text-[10px] text-muted-foreground">{p.reasons.slice(0, 2).join(" · ")}</p> : null}</>}</SourceValue>
          </article>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">Read-only overview. Claims, listing payments, curation contributions and withdrawals must still be completed through their dedicated verified actions.</p>
      </> : null}
    </section>
  )
}
