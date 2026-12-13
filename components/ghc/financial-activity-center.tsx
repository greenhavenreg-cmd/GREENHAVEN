"use client"

import { useCallback, useEffect, useState } from "react"
import { Activity, AlertCircle, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react"

type Entry = {
  id: string; asset?: string; family?: string; type?: string; amount?: string | null
  amountAtomic?: string | null; grossAmount?: string | null; platformFee?: string | null
  status?: string; reference?: string | null; description?: string; createdAt?: string; source?: string
}
type Statement = {
  ok?: boolean; entries?: Entry[]; sources?: Record<string, { status: string; count?: number; error?: string }>
  completeness?: string; unavailableSources?: number; policy?: string; error?: string
}

function displayAmount(entry: Entry) {
  if (entry.asset === "PI" && entry.amountAtomic != null) {
    try {
      const atomic = BigInt(entry.amountAtomic)
      const whole = atomic / 10_000_000n
      const fraction = (atomic % 10_000_000n).toString().padStart(7, "0").replace(/0+$/, "")
      return `${whole.toLocaleString()}${fraction ? `.${fraction}` : ""} PI`
    } catch { return "PI amount unavailable" }
  }
  const n = Number(entry.amount)
  return Number.isFinite(n) ? `${n.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${entry.asset || "asset"}` : "Amount unavailable"
}

function dateLabel(value?: string) {
  if (!value) return "Date unavailable"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString()
}

export function FinancialActivityCenter() {
  const [data, setData] = useState<Statement | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError("")
    try {
      const response = await fetch("/api/economy/statement?limit=50", { credentials: "same-origin", cache: "no-store", signal })
      const body = await response.json() as Statement
      if (!response.ok || body.ok !== true) throw new Error(body.error || "FINANCIAL_STATEMENT_UNAVAILABLE")
      setData(body)
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return
      setError(cause instanceof Error ? cause.message : "FINANCIAL_STATEMENT_UNAVAILABLE")
    } finally { if (!signal?.aborted) setLoading(false) }
  }, [])
  useEffect(() => { const controller = new AbortController(); void refresh(controller.signal); return () => controller.abort() }, [refresh])

  return <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-label="Financial activity statement">
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2"><span className="rounded-xl bg-emerald-50 p-2 text-emerald-700"><Activity className="h-5 w-5" /></span><div><h3 className="font-semibold text-slate-900">Financial activity statement</h3><p className="text-xs text-slate-500">GHC and PI shown on separate asset rails</p></div></div>
      <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh</button>
    </div>
    {error && <div role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="h-4 w-4 shrink-0" />Unable to load statement: {error}</div>}
    {data && <>
      <div className={`mt-3 flex items-center gap-2 rounded-lg p-2 text-xs ${data.completeness === "complete" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
        {data.completeness === "complete" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
        {data.completeness === "complete" ? "All statement sources responded." : `${data.unavailableSources || 0} statement source(s) unavailable. Results are partial; unavailable sources are not treated as zero.`}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{Object.entries(data.sources || {}).map(([name, source]) => <span key={name} className={`rounded-full px-2 py-1 text-[10px] ${source.status === "available" ? "bg-slate-100 text-slate-700" : "bg-amber-100 text-amber-900"}`}>{name.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`)} · {source.status}</span>)}</div>
      <div className="mt-3 divide-y divide-slate-100">
        {(data.entries || []).map((entry) => <article key={entry.id} className="flex items-start justify-between gap-3 py-3">
          <div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{entry.description || entry.type || "Financial activity"}</p><p className="mt-0.5 text-xs text-slate-500">{entry.family || "wallet"} · {entry.status || "status unavailable"} · {dateLabel(entry.createdAt)}</p>{entry.reference && <p className="mt-0.5 truncate text-[10px] text-slate-400">Ref: {entry.reference}</p>}</div>
          <div className="shrink-0 text-right"><p className="text-sm font-semibold tabular-nums text-slate-900">{displayAmount(entry)}</p>{entry.platformFee != null && <p className="text-[10px] text-slate-500">Fee {entry.platformFee} {entry.asset}</p>}</div>
        </article>)}
        {!loading && (data.entries || []).length === 0 && <p className="py-6 text-center text-sm text-slate-500">No financial activity is available in the selected sources yet.</p>}
      </div>
      <p className="mt-2 flex items-start gap-1.5 border-t pt-3 text-[11px] leading-relaxed text-slate-500"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />{data.policy || "Read-only statement. Ledger services remain authoritative."}</p>
    </>}
    {loading && !data && <p className="py-6 text-center text-sm text-slate-500">Loading financial activity…</p>}
  </section>
}
