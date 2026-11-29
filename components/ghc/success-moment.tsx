"use client"

/**
 * RUN524 — The Haven Seal.
 *
 * A single, global host for the moments that deserve to be felt: a confirmed
 * payment, a completed withdrawal, a new account, a returning sign-in.
 *
 * Design: a deep forest veil, an engraved gold seal whose ring draws itself,
 * a laurel that grows around it, one inscribed mark (a check for money, a heart
 * for people), a single expanding ring of light, and a slow drift of gold
 * embers. Serif headline, uppercase eyebrow, tabular count-up for amounts.
 * Restraint over confetti. Everything is CSS-only; reduced-motion users get the
 * same message instantly with no animation, no haptics and no sound.
 *
 * Truth contract: this component only renders what a caller emitted through
 * `celebrate()` after a confirmed outcome (see lib/success-moment.ts).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"
import {
  SUCCESS_MOMENT_EVENT,
  normalizeSuccessMoment,
  type SuccessMoment,
} from "@/lib/success-moment"

const BRIEF_MS = 3200
const LEAVE_MS = 260
const DEDUPE_MS = 8000
const MAX_QUEUE = 3
const SOUND_KEY = "gh:celebrate-sound"

/* ---------- geometry (computed once; deterministic, no randomness) ---------- */

const CX = 60
const CY = 60
const LAUREL_R = 41
const LEAF_COUNT = 8
const LEAF_FROM = 78
const LEAF_SPAN = 140

function polar(angleDeg: number, r: number): [number, number] {
  const t = (angleDeg * Math.PI) / 180
  return [CX + r * Math.cos(t), CY + r * Math.sin(t)]
}

const LAUREL_STEM = (() => {
  const [x1, y1] = polar(LEAF_FROM, LAUREL_R)
  const [x2, y2] = polar(LEAF_FROM - LEAF_SPAN, LAUREL_R)
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${LAUREL_R} ${LAUREL_R} 0 0 0 ${x2.toFixed(2)} ${y2.toFixed(2)}`
})()

const LAUREL_LEAVES = Array.from({ length: LEAF_COUNT }, (_, i) => {
  const a = LEAF_FROM - i * (LEAF_SPAN / (LEAF_COUNT - 1))
  const outer = i % 2 === 0
  const [x, y] = polar(a, LAUREL_R + (outer ? 3.4 : -3.4))
  return { x, y, rot: a + (outer ? 34 : -34), i }
})

/** Gold embers: horizontal offset (%), delay (ms), duration (ms), size (px). */
const EMBERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-30, 1000, 5200, 3], [-22, 1500, 6100, 2], [-14, 1150, 5600, 4], [-8, 1850, 6400, 2],
  [-2, 1300, 5000, 3], [4, 2000, 6200, 2], [10, 1100, 5800, 4], [16, 1700, 5400, 2],
  [22, 1400, 6000, 3], [28, 2100, 5300, 2], [-26, 2300, 6600, 2], [-5, 2500, 6000, 3],
  [13, 2400, 6500, 2], [25, 1900, 5700, 4],
]

/* ---------- small helpers ---------- */

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
  } catch {
    return false
  }
}

function softHaptic() {
  try {
    if (prefersReducedMotion()) return
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([14, 46, 24])
    }
  } catch { /* haptics are decoration only */ }
}

/** A quiet three-note rising arpeggio. Off for reduced motion or when the user muted it. */
function softChime() {
  try {
    if (prefersReducedMotion()) return
    if (window.localStorage.getItem(SOUND_KEY) === "off") return
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    const master = ctx.createGain()
    master.gain.value = 0.9
    master.connect(ctx.destination)
    const start = ctx.currentTime + 0.02
    ;[523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.value = freq
      const t0 = start + idx * 0.12
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(0.045, t0 + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5)
      osc.connect(gain)
      gain.connect(master)
      osc.start(t0)
      osc.stop(t0 + 1.6)
    })
    window.setTimeout(() => { void ctx.close().catch(() => undefined) }, 2400)
  } catch { /* sound is decoration only */ }
}

/* ---------- pieces ---------- */

function CountUp({ value, decimals, unit }: { value: number; decimals: number; unit: string }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const delay = 950
    const duration = 1100
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0 - delay) / duration))
      setShown(value * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  const fmt = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return (
    <p className="ghm-amount">
      <span className="sr-only">{`${unit ? `${unit} ` : ""}${fmt(value)}`}</span>
      <span aria-hidden="true">
        {unit ? <span className="ghm-amount-unit">{unit}</span> : null}
        {fmt(shown)}
      </span>
    </p>
  )
}

function Seal({ kind }: { kind: SuccessMoment["kind"] }) {
  const heart = kind === "registration" || kind === "login"
  return (
    <svg className="ghm-seal" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle className="ghm-ring-ticks" cx={CX} cy={CY} r="50" pathLength={100} />
      <circle className="ghm-ring" cx={CX} cy={CY} r="55" pathLength={100} />
      {[false, true].map((mirror) => (
        <g key={mirror ? "r" : "l"} transform={mirror ? "translate(120 0) scale(-1 1)" : undefined}>
          <path className="ghm-laurel-stem" d={LAUREL_STEM} pathLength={100} />
          {LAUREL_LEAVES.map((leaf) => (
            <ellipse
              key={leaf.i}
              className="ghm-leaf"
              cx={leaf.x}
              cy={leaf.y}
              rx="2.7"
              ry="6.4"
              transform={`rotate(${leaf.rot.toFixed(1)} ${leaf.x.toFixed(2)} ${leaf.y.toFixed(2)})`}
              style={{ animationDelay: `${520 + leaf.i * 70}ms` }}
            />
          ))}
        </g>
      ))}
      {heart ? (
        <path
          className="ghm-mark"
          pathLength={100}
          transform="translate(35 36) scale(2.1)"
          d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
          style={{ strokeWidth: 1.5 }}
        />
      ) : (
        <path className="ghm-mark" pathLength={100} d="M41 62 L54.5 75.5 L81 45" />
      )}
    </svg>
  )
}

/* ---------- host ---------- */

export function SuccessMomentHost() {
  const [current, setCurrent] = useState<SuccessMoment | null>(null)
  const [leaving, setLeaving] = useState(false)
  const queueRef = useRef<SuccessMoment[]>([])
  const recentRef = useRef<Map<string, number>>(new Map())
  const currentRef = useRef<SuccessMoment | null>(null)
  const leaveTimerRef = useRef<number | null>(null)
  currentRef.current = current

  const show = useCallback((m: SuccessMoment) => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current)
      leaveTimerRef.current = null
    }
    setLeaving(false)
    setCurrent(m)
  }, [])

  const dismiss = useCallback(() => {
    if (!currentRef.current || leaveTimerRef.current !== null) return
    setLeaving(true)
    const wait = prefersReducedMotion() ? 0 : LEAVE_MS
    leaveTimerRef.current = window.setTimeout(() => {
      leaveTimerRef.current = null
      const next = queueRef.current.shift() ?? null
      setLeaving(false)
      setCurrent(next)
    }, wait)
  }, [])

  useEffect(() => {
    const onCelebrate = (event: Event) => {
      const m = normalizeSuccessMoment((event as CustomEvent).detail)
      if (!m) return
      const now = Date.now()
      const recent = recentRef.current
      for (const [k, t] of recent) if (now - t > DEDUPE_MS) recent.delete(k)
      if (recent.has(m.key)) return
      recent.set(m.key, now)

      const cur = currentRef.current
      if (!cur) return show(m)
      // A deliberate moment outranks a brief welcome; a brief welcome never waits behind a moment.
      if (cur.variant === "brief" && m.variant === "moment") return show(m)
      if (m.variant === "brief") return
      if (queueRef.current.length < MAX_QUEUE) queueRef.current.push(m)
    }
    window.addEventListener(SUCCESS_MOMENT_EVENT, onCelebrate)
    return () => {
      window.removeEventListener(SUCCESS_MOMENT_EVENT, onCelebrate)
      if (leaveTimerRef.current !== null) window.clearTimeout(leaveTimerRef.current)
    }
  }, [show])

  // Feel: haptic + chime once per moment (never for the brief sign-in welcome).
  const shownKeyRef = useRef("")
  useEffect(() => {
    if (!current || current.variant !== "moment") return
    const stamp = `${current.key}:${current.title}`
    if (shownKeyRef.current === stamp) return
    shownKeyRef.current = stamp
    softHaptic()
    softChime()
  }, [current])

  // The brief welcome fades by itself.
  useEffect(() => {
    if (!current || current.variant !== "brief") return
    const t = window.setTimeout(dismiss, BRIEF_MS)
    return () => window.clearTimeout(t)
  }, [current, dismiss])

  const modal = Boolean(current && current.variant === "moment")
  const dialogRef = useDialogA11y<HTMLDivElement>(modal, dismiss)
  const ids = useMemo(() => ({ title: "ghm-title", message: "ghm-message" }), [])

  if (!current) return null
  const c = current
  const stateClass = `ghm-root ghm-${c.kind} ghm-${c.variant}${leaving ? " ghm-leaving" : ""}`

  const art = (
    <div className="ghm-stage">
      <div className="ghm-bloom" aria-hidden="true" />
      <div className="ghm-shock" aria-hidden="true" />
      <div className="ghm-embers" aria-hidden="true">
        {EMBERS.map(([x, delay, dur, size], i) => (
          <span
            key={i}
            className="ghm-ember"
            style={{
              left: `${50 + x}%`,
              width: size,
              height: size,
              animationDelay: `${delay}ms`,
              animationDuration: `${dur}ms`,
            }}
          />
        ))}
      </div>
      <Seal kind={c.kind} />
      <p className="ghm-eyebrow">{c.eyebrow}</p>
      <h2 id={ids.title} className="ghm-title">{c.title}</h2>
      <div className="ghm-rule" aria-hidden="true"><i /></div>
      {c.amountValue !== null ? (
        <CountUp value={c.amountValue} decimals={c.amountDecimals} unit={c.amountUnit} />
      ) : null}
      {c.message ? <p id={ids.message} className="ghm-message">{c.message}</p> : null}
      {c.detail ? <p className="ghm-detail">{c.detail}</p> : null}
      {c.variant === "moment" ? (
        <button type="button" className="ghm-cta" data-dialog-initial-focus onClick={dismiss}>
          Continue
        </button>
      ) : null}
    </div>
  )

  if (c.variant === "brief") {
    return (
      <div className={stateClass} role="status" aria-live="polite" onClick={dismiss}>
        <div className="ghm-veil" aria-hidden="true" />
        {art}
        <span className="sr-only">Tap anywhere to dismiss</span>
      </div>
    )
  }

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={stateClass}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ids.title}
      aria-describedby={c.message ? ids.message : undefined}
    >
      <button type="button" className="ghm-veil" data-dialog-dismiss aria-label="Close" onClick={dismiss} />
      {art}
    </div>
  )
}
