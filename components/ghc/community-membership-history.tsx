"use client"

import { useEffect, useState } from "react"
import { CalendarClock, UsersRound } from "lucide-react"

type Stats = { total?: number; today?: number; last7Days?: number; last30Days?: number; last3Months?: number; last6Months?: number; last12Months?: number; selectedRange?: number; firstJoinedAt?: string | null; lastJoinedAt?: string | null }
type Period = "today" | "7d" | "30d" | "3m" | "6m" | "12m" | "all"
const periods: { value: Period; label: string; field: keyof Stats }[] = [
  { value: "today", label: "Today", field: "today" }, { value: "7d", label: "7 days", field: "last7Days" },
  { value: "30d", label: "30 days", field: "last30Days" }, { value: "3m", label: "3 months", field: "last3Months" },
  { value: "6m", label: "6 months", field: "last6Months" }, { value: "12m", label: "12 months", field: "last12Months" }, { value: "all", label: "All time", field: "total" },
]
const fmt = (n: unknown) => typeof n === "number" && Number.isFinite(n) ? new Intl.NumberFormat().format(n) : "—"
const date = (s?: string | null) => s ? new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "Not available"

export function CommunityMembershipHistory({ communityId }: { communityId: string }) {
  const [stats, setStats] = useState<Stats | null>(null)
  const [period, setPeriod] = useState<Period>("7d")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setBusy(true)
    fetch(`/api/community-statistics?communityId=${encodeURIComponent(communityId)}`, { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (r) => { const data = await r.json(); if (!r.ok || data.ok !== true) throw new Error("unavailable"); setStats(data as Stats) })
      .catch(() => { if (!controller.signal.aborted) setStats(null) })
      .finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [communityId])
  const selected = periods.find((item) => item.value === period)!
  return (
    <section aria-label="Community membership history" className="mx-3 my-2 rounded-xl border border-emerald-800/10 bg-gradient-to-r from-emerald-50/80 to-white p-3 dark:border-emerald-300/10 dark:from-emerald-950/30 dark:to-card">
      <div className="flex items-center gap-2"><UsersRound size={16} className="text-emerald-700 dark:text-emerald-300" /><h2 className="text-xs font-bold">Community growth</h2><span className="ml-auto text-[10px] text-muted-foreground">{busy ? "Updating…" : "Membership history"}</span></div>
      <div className="mt-2 flex items-end justify-between gap-3"><div><div className="text-2xl font-extrabold tracking-tight">{fmt(stats?.total)}</div><div className="text-[10px] text-muted-foreground">Current members</div></div><div className="text-right"><div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{fmt(stats?.[selected.field])}</div><div className="text-[10px] text-muted-foreground">Joined · {selected.label}</div></div></div>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Membership date range">{periods.map((item) => <button key={item.value} type="button" onClick={() => setPeriod(item.value)} aria-pressed={period === item.value} className={`shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ring-1 transition ${period === item.value ? "bg-emerald-700 text-white ring-emerald-700 dark:bg-emerald-500 dark:text-emerald-950" : "bg-background/80 text-muted-foreground ring-border hover:text-foreground"}`}>{item.label}</button>)}</div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-border/60 pt-2 text-[10px] text-muted-foreground"><span className="inline-flex items-center gap-1"><CalendarClock size={12} /> First member: {date(stats?.firstJoinedAt)}</span><span>Latest join: {date(stats?.lastJoinedAt)}</span></div>
      {!stats ? <p className="mt-1 text-[10px] text-muted-foreground">Historical statistics are temporarily unavailable.</p> : null}
    </section>
  )
}
