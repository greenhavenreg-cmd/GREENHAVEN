"use client"

import { useEffect, useState } from "react"
import { ArrowUpRight, CalendarDays, Globe2, Sparkles, UsersRound, X } from "lucide-react"

type Stats = {
  total?: number; today?: number; last7Days?: number; last30Days?: number
  last3Months?: number; last6Months?: number; last12Months?: number
  firstJoinedAt?: string | null; asOf?: string
}
const slides = [
  { key: "total", label: "People in GreenHaven", hint: "One growing ecosystem", icon: UsersRound },
  { key: "last7Days", label: "Joined in the last 7 days", hint: "A community growing together", icon: ArrowUpRight },
  { key: "last30Days", label: "Joined in the last 30 days", hint: "New connections, fresh ideas", icon: Sparkles },
  { key: "last3Months", label: "Joined in the last 3 months", hint: "Every member adds to our story", icon: Globe2 },
] as const
const number = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? new Intl.NumberFormat().format(value) : "—"

export function PlatformGrowthCard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [slide, setSlide] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const response = await fetch("/api/community-statistics", { credentials: "same-origin", cache: "no-store" })
        const payload = await response.json() as Stats & { ok?: boolean }
        if (active && response.ok && payload.ok === true) setStats(payload)
      } catch { /* The Feed remains usable when aggregate statistics are unavailable. */ }
    }
    void load()
    const refresh = window.setInterval(() => void load(), 5 * 60_000)
    const rotate = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), 8_000)
    return () => { active = false; window.clearInterval(refresh); window.clearInterval(rotate) }
  }, [])
  if (dismissed || !stats) return null
  const current = slides[slide]!
  const Icon = current.icon
  const value = stats[current.key]
  return (
    <section aria-label="GreenHaven network growth" className="relative mx-1 mb-3 overflow-hidden rounded-2xl border border-emerald-800/10 bg-gradient-to-r from-emerald-50 via-white to-teal-50 px-4 py-3 shadow-sm dark:border-emerald-300/10 dark:from-emerald-950/45 dark:via-card dark:to-teal-950/30 sm:mx-2">
      <div className="pointer-events-none absolute -right-7 -top-10 h-28 w-28 rounded-full bg-emerald-400/10 blur-2xl" />
      <div className="relative flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm dark:bg-emerald-500 dark:text-emerald-950"><Icon size={21} aria-hidden="true" /></div>
        <div className="min-w-0 flex-1" aria-live="polite" aria-atomic="true">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-800 dark:text-emerald-300"><span>GreenHaven network</span><span className="h-1 w-1 rounded-full bg-emerald-500" /><span>Live stats</span></div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5"><span className="text-xl font-bold tracking-tight text-foreground">{number(value)}</span><span className="text-xs font-semibold text-foreground/80">{current.label}</span></div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{current.hint}{stats.firstJoinedAt ? ` · Since ${new Date(stats.firstJoinedAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : ""}</p>
        </div>
        <button type="button" onClick={() => setDismissed(true)} aria-label="Hide network growth card" className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:hover:bg-white/10"><X size={15} /></button>
      </div>
      <div className="relative mt-2 flex items-center justify-between border-t border-emerald-900/10 pt-2 text-[10px] text-muted-foreground dark:border-white/10"><span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Today {number(stats.today)} · 30 days {number(stats.last30Days)}</span><span className="flex gap-1" aria-label={`Slide ${slide + 1} of ${slides.length}`}>{slides.map((item, index) => <span key={item.key} className={`h-1.5 rounded-full transition-all ${index === slide ? "w-4 bg-emerald-600" : "w-1.5 bg-emerald-600/20"}`} />)}</span></div>
    </section>
  )
}
