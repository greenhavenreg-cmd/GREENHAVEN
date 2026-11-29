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
import { brandAssets } from "@/lib/design-system"
import {
  MOTION,
  SUCCESS_MOMENT_EVENT,
  normalizeSuccessMoment,
  readableDwellMs,
  type SuccessMoment,
} from "@/lib/success-moment"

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

/** Gold embers: horizontal offset (%), delay (ms), duration (ms), size (px). One pass, all finished by 5 s. */
const EMBERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-30, 1000, 3400, 3], [-22, 1250, 3600, 2], [-14, 1100, 3300, 4], [-8, 1400, 3500, 2],
  [-2, 1050, 3200, 3], [4, 1450, 3500, 2], [10, 1000, 3400, 4], [16, 1300, 3300, 2],
  [22, 1150, 3500, 3], [28, 1500, 3300, 2], [-26, 1350, 3600, 2], [-5, 1500, 3400, 3],
  [13, 1200, 3600, 2], [25, 1400, 3300, 4],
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
  const isGhc = unit === "GHC"
  return (
    <p className={`ghm-amount${isGhc ? " ghm-amount-ghc" : ""}`}>
      <span className="sr-only">{`${unit ? `${unit} ` : ""}${fmt(value)}`}</span>
      <span aria-hidden="true">
        {isGhc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="ghm-amount-coin" src={brandAssets.ghcCoinMedium} alt="" width={64} height={64} decoding="async" draggable={false} />
        ) : unit ? (
          <span className="ghm-amount-unit">{unit}</span>
        ) : null}
        {fmt(shown)}
        {isGhc ? <span className="ghm-amount-code">GHC</span> : null}
      </span>
    </p>
  )
}

function Seal() {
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
    </svg>
  )
}

/** The seal with its brand emblem: the official GHC coin for money, the official logo mark otherwise. */
function SealEmblem({ emblem }: { emblem: SuccessMoment["emblem"] }) {
  return (
    <div className={`ghm-seal-wrap ghm-emblem-${emblem}`}>
      <Seal />
      {emblem === "coin" ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ghm-coin" src={brandAssets.ghcCoinLogo} alt="" width={128} height={128} decoding="async" draggable={false} aria-hidden="true" />
          <i className="ghm-coin-shine" aria-hidden="true" />
          <span className="ghm-badge" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="100%" height="100%" focusable="false">
              <path d="M3.6 8.4 L6.8 11.4 L12.4 4.9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ghm-logo-mark" src={brandAssets.greenHavenMarkDark} alt="" width={652} height={522} decoding="async" draggable={false} aria-hidden="true" />
      )}
    </div>
  )
}

/* ---------- banner (funds that arrive while you are doing something else) ---------- */

function fmtAmount(value: number, decimals: number): string {
  return value.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function BannerView({
  m,
  leaving,
  onClose,
  onOpen,
}: {
  m: SuccessMoment
  leaving: boolean
  onClose: () => void
  onOpen: () => void
}) {
  const dwell = Math.max(6000, readableDwellMs(m.eyebrow, m.detail, m.message) + 1500)
  const remainingRef = useRef(dwell)
  const startedRef = useRef(0)
  const timerRef = useRef<number | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  const resume = useCallback(() => {
    if (timerRef.current !== null) return
    startedRef.current = Date.now()
    timerRef.current = window.setTimeout(() => closeRef.current(), remainingRef.current)
  }, [])
  const pause = useCallback(() => {
    if (timerRef.current === null) return
    window.clearTimeout(timerRef.current)
    timerRef.current = null
    remainingRef.current = Math.max(1500, remainingRef.current - (Date.now() - startedRef.current))
  }, [])

  useEffect(() => {
    remainingRef.current = dwell
    resume()
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [dwell, resume])

  const amountText = m.amountValue !== null ? `${m.amountUnit ? `${m.amountUnit} ` : ""}${fmtAmount(m.amountValue, m.amountDecimals)}` : ""
  return (
    <div
      className={`ghm-banner${leaving ? " ghm-banner-leaving" : ""}`}
      role="status"
      aria-live="polite"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
      onTouchStart={pause}
      onTouchEnd={resume}
    >
      <button type="button" className="ghm-banner-main" onClick={onOpen} aria-label={`${m.eyebrow}. ${amountText}. ${m.detail}. Open wallet`}>
        <span className="ghm-mini-wrap" aria-hidden="true">
          <svg className="ghm-mini" viewBox="0 0 48 48" focusable="false">
            <circle className="ghm-mini-ring" cx="24" cy="24" r="22" pathLength={100} />
            {m.amountUnit === "GHC" ? null : <path className="ghm-mini-mark" d="M15 25 L21.5 31.5 L33 18" pathLength={100} />}
          </svg>
          {m.amountUnit === "GHC" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ghm-mini-coin" src={brandAssets.ghcCoinMedium} alt="" width={64} height={64} decoding="async" draggable={false} />
          ) : null}
        </span>
        <span className="ghm-banner-text">
          <span className="ghm-banner-eyebrow">{m.eyebrow}</span>
          {amountText ? <span className="ghm-banner-amount" aria-hidden="true">+ {amountText}</span> : null}
          {m.detail ? <span className="ghm-banner-detail" aria-hidden="true">{m.detail}</span> : null}
        </span>
      </button>
      <button type="button" className="ghm-banner-close" onClick={onClose} aria-label="Dismiss">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
          <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </svg>
      </button>
      <i className="ghm-banner-sheen" aria-hidden="true" />
    </div>
  )
}

/* ---------- host ---------- */

export function SuccessMomentHost() {
  const [current, setCurrent] = useState<SuccessMoment | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [banner, setBanner] = useState<SuccessMoment | null>(null)
  const [bannerLeaving, setBannerLeaving] = useState(false)
  const queueRef = useRef<SuccessMoment[]>([])
  const bannerQueueRef = useRef<SuccessMoment[]>([])
  const recentRef = useRef<Map<string, number>>(new Map())
  const currentRef = useRef<SuccessMoment | null>(null)
  const bannerRef = useRef<SuccessMoment | null>(null)
  const leaveTimerRef = useRef<number | null>(null)
  const bannerLeaveTimerRef = useRef<number | null>(null)
  currentRef.current = current
  bannerRef.current = banner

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
    const wait = prefersReducedMotion() ? 0 : MOTION.exitMs + 40
    leaveTimerRef.current = window.setTimeout(() => {
      leaveTimerRef.current = null
      const next = queueRef.current.shift() ?? null
      setLeaving(false)
      setCurrent(next)
    }, wait)
  }, [])

  // Banners never stack on top of a full-screen moment; they wait their turn.
  const pumpBanner = useCallback(() => {
    if (bannerRef.current || bannerLeaveTimerRef.current !== null) return
    if (currentRef.current && currentRef.current.variant === "moment") return
    const next = bannerQueueRef.current.shift()
    if (!next) return
    setBannerLeaving(false)
    setBanner(next)
  }, [])

  const dismissBanner = useCallback(() => {
    if (!bannerRef.current || bannerLeaveTimerRef.current !== null) return
    setBannerLeaving(true)
    const wait = prefersReducedMotion() ? 0 : MOTION.exitMs + 40
    bannerLeaveTimerRef.current = window.setTimeout(() => {
      bannerLeaveTimerRef.current = null
      bannerRef.current = null
      setBannerLeaving(false)
      setBanner(null)
      pumpBanner()
    }, wait)
  }, [pumpBanner])

  useEffect(() => {
    const onCelebrate = (event: Event) => {
      const m = normalizeSuccessMoment((event as CustomEvent).detail)
      if (!m) return
      const now = Date.now()
      const recent = recentRef.current
      for (const [k, t] of recent) if (now - t > DEDUPE_MS) recent.delete(k)
      if (recent.has(m.key)) return
      recent.set(m.key, now)

      if (m.variant === "banner") {
        if (bannerQueueRef.current.length < MAX_QUEUE) bannerQueueRef.current.push(m)
        pumpBanner()
        return
      }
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
      if (bannerLeaveTimerRef.current !== null) window.clearTimeout(bannerLeaveTimerRef.current)
    }
  }, [show, pumpBanner])

  // Warm the official brand art once so the first moment never pops images in late.
  useEffect(() => {
    const warm = () => {
      for (const src of [brandAssets.ghcCoinLogo, brandAssets.ghcCoinMedium, brandAssets.greenHavenMarkDark, brandAssets.greenHavenLockupDark]) {
        const img = new Image()
        img.decoding = "async"
        img.src = src
      }
    }
    const w = window as unknown as { requestIdleCallback?: (cb: () => void) => number }
    if (typeof w.requestIdleCallback === "function") w.requestIdleCallback(warm)
    else window.setTimeout(warm, 1500)
  }, [])

  // When a full-screen moment closes, let a waiting banner in.
  useEffect(() => { pumpBanner() }, [current, pumpBanner])

  // Feel: haptic + chime once per moment or banner (never for the brief sign-in welcome).
  const shownKeyRef = useRef("")
  useEffect(() => {
    const m = current && current.variant === "moment" ? current : banner
    if (!m) return
    const stamp = `${m.key}:${m.title}`
    if (shownKeyRef.current === stamp) return
    shownKeyRef.current = stamp
    softHaptic()
    softChime()
  }, [current, banner])

  // The brief welcome fades by itself, after long enough to read it.
  useEffect(() => {
    if (!current || current.variant !== "brief") return
    const t = window.setTimeout(dismiss, readableDwellMs(current.eyebrow, current.title, current.message))
    return () => window.clearTimeout(t)
  }, [current, dismiss])

  const openWallet = useCallback(() => {
    try { window.dispatchEvent(new CustomEvent("ghc:open-wallet")) } catch { /* navigation is optional */ }
    dismissBanner()
  }, [dismissBanner])

  const modal = Boolean(current && current.variant === "moment")
  const dialogRef = useDialogA11y<HTMLDivElement>(modal, dismiss)
  const ids = useMemo(() => ({ title: "ghm-title", message: "ghm-message" }), [])

  const bannerNode = banner ? <BannerView key={banner.key} m={banner} leaving={bannerLeaving} onClose={dismissBanner} onOpen={openWallet} /> : null
  if (!current) return bannerNode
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
      <SealEmblem emblem={c.emblem} />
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ghm-signature" src={brandAssets.greenHavenLockupDark} alt="" width={1182} height={193} decoding="async" draggable={false} aria-hidden="true" />
    </div>
  )

  if (c.variant === "brief") {
    return (
      <>
        <div className={stateClass} role="status" aria-live="polite" onClick={dismiss}>
          <div className="ghm-veil" aria-hidden="true" />
          {art}
          <span className="sr-only">Tap anywhere to dismiss</span>
        </div>
        {bannerNode}
      </>
    )
  }

  return (
    <>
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
      {bannerNode}
    </>
  )
}
