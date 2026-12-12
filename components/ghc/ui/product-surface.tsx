"use client"

/**
 * Shared product chrome for Home, Profile, Wallet, Rewards, Membership, Marketplace.
 * Presentation only — never grants entitlements or changes financial authority.
 */
import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { Sparkles } from "lucide-react"

const TONE_CLASS = {
  default: "border-border/70 bg-card",
  emerald: "border-emerald-200/70 bg-emerald-50/55 dark:border-emerald-900/70 dark:bg-emerald-950/25",
  violet: "border-violet-200/70 bg-violet-50/55 dark:border-violet-900/70 dark:bg-violet-950/25",
  amber: "border-amber-200/70 bg-amber-50/55 dark:border-amber-900/70 dark:bg-amber-950/25",
} as const

const ICON_TONE_CLASS = {
  default: "bg-muted text-foreground",
  emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200",
  violet: "bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100",
} as const

export function SurfaceIntro({
  kicker,
  title,
  body,
  action,
  tone = "default",
  icon: Icon = Sparkles,
}: {
  kicker?: string
  title: string
  body?: string
  action?: ReactNode
  tone?: keyof typeof TONE_CLASS
  icon?: LucideIcon
}) {
  return (
    <section
      data-gh-card="surface-intro"
      data-gh-surface="card"
      className={`relative mx-3 mt-3 overflow-hidden rounded-[1.35rem] border p-4 shadow-[var(--gh-card-shadow)] ${TONE_CLASS[tone]}`}
      aria-label={title}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ICON_TONE_CLASS[tone]}`} aria-hidden="true">
          <Icon size={17} strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          {kicker ? <p className="text-[10px] font-bold uppercase tracking-[.14em] text-muted-foreground">{kicker}</p> : null}
          <h2 className="mt-0.5 text-[15px] font-extrabold leading-snug tracking-[-.025em] text-foreground">{title}</h2>
          {body ? <p className="mt-1.5 max-w-2xl text-xs leading-[1.65] text-muted-foreground">{body}</p> : null}
          {action ? <div className="mt-3 flex flex-wrap items-center gap-2">{action}</div> : null}
        </div>
      </div>
    </section>
  )
}

export function EconomyActionStrip({
  items,
}: {
  items: Array<{
    id: string
    label: string
    hint: string
    onClick: () => void
    accent?: "emerald" | "violet" | "amber" | "slate"
  }>
}) {
  const accentMap = {
    emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
    violet: "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-200",
    amber: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-100",
    slate: "bg-muted text-foreground",
  } as const

  return (
    <div className="mx-3 mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Account economy">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={item.onClick}
          data-gh-interactive="card"
          className="gh-card-interactive flex min-h-[4.75rem] flex-col items-center justify-center gap-1 rounded-2xl border border-border/70 bg-card px-1.5 py-2.5 text-center shadow-[var(--gh-card-shadow)] transition active:scale-[0.98]"
        >
          <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-[11px] font-black ${accentMap[item.accent || "slate"]}`} aria-hidden="true">
            {item.label.slice(0, 1)}
          </span>
          <span className="text-[11px] font-bold text-foreground">{item.label}</span>
          <span className="max-w-full truncate text-[10px] text-muted-foreground">{item.hint}</span>
        </button>
      ))}
    </div>
  )
}
