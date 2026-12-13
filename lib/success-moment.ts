/**
 * RUN524 — Success moments.
 *
 * One tiny, dependency-free contract for "something worth feeling just
 * happened": a confirmed payment, a completed withdrawal, a new account, a
 * returning sign-in. Callers emit `ghc:celebrate`; the single host mounted in
 * the authenticated shell (components/ghc/success-moment.tsx) renders it.
 *
 * Rules every caller must follow:
 *  - Emit ONLY after the server (or Pi) has confirmed the outcome. A moment is a
 *    promise to the user; never celebrate an optimistic or pending result.
 *  - Pass a stable `key` for the same real-world event so duplicate emits
 *    (retries, double listeners) collapse into one moment.
 */

export const SUCCESS_MOMENT_EVENT = "ghc:celebrate"

export type SuccessMomentKind =
  | "payment"
  | "withdrawal"
  | "membership"
  | "registration"
  | "login"
  | "received"

/**
 * Brand identity of a moment: money moments carry the GreenHaven Coin (GHC); every other moment
 * carries the official GreenHaven logo mark. Official assets only (see components/ghc/brand-logo.tsx).
 */
export type SuccessMomentEmblem = "coin" | "logo"

export function emblemForKind(kind: SuccessMomentKind): SuccessMomentEmblem {
  return kind === "registration" || kind === "login" ? "logo" : "coin"
}

export interface SuccessMomentInput {
  kind: SuccessMomentKind
  /** Stable id of the real-world event; repeated keys within a few seconds are ignored. */
  key: string
  /** Small uppercase line above the title, e.g. "Withdrawal complete". */
  eyebrow?: string
  title?: string
  message?: string
  /** Optional numeric amount, shown with a count-up (e.g. 12.5 with unit "π"). */
  amountValue?: number
  amountUnit?: string
  amountDecimals?: number
  /** Quiet closing line, e.g. a short reference. */
  detail?: string
}

export interface SuccessMoment {
  kind: SuccessMomentKind
  key: string
  emblem: SuccessMomentEmblem
  eyebrow: string
  title: string
  message: string
  amountValue: number | null
  amountUnit: string
  amountDecimals: number
  detail: string
  /**
   * "moment": full-screen, waits for a tap (money you moved, new account).
   * "brief": full-screen welcome that fades on its own (sign-in).
   * "banner": non-blocking top banner for funds that arrive while you are doing something else.
   */
  variant: "moment" | "brief" | "banner"
}

const KINDS: readonly SuccessMomentKind[] = ["payment", "withdrawal", "membership", "registration", "login", "received"]

/**
 * Timing scale (one source of truth for the host; the stylesheet mirrors it).
 * - Enter 400 ms / exit 200 ms: Material 3 guidance for large surfaces, exits shorter than entrances.
 * - Seal draw 1.2 s and stagger of ~120 ms: a deliberate build, never a flash.
 * - Nothing animates for longer than 5 s (WCAG 2.2.2) and nothing flashes (WCAG 2.3.1): a single
 *   soft light sweep, no strobing, no infinite loops.
 * - Auto-dismissed surfaces stay long enough to read (WCAG 2.2.1 spirit): 1.5 s + 0.3 s per word,
 *   never under 4 s, never over 9 s, paused while hovered or focused. Money moments never
 *   auto-dismiss; they wait for the person.
 */
export const MOTION = {
  enterMs: 400,
  exitMs: 200,
  minDwellMs: 4000,
  maxDwellMs: 9000,
} as const

export function readableDwellMs(...parts: string[]): number {
  const words = parts.join(" ").split(/\s+/).filter(Boolean).length
  const ms = 1500 + words * 300
  return Math.min(MOTION.maxDwellMs, Math.max(MOTION.minDwellMs, ms))
}

const DEFAULT_COPY: Record<SuccessMomentKind, { eyebrow: string; title: string; message: string }> = {
  payment: {
    eyebrow: "Payment received",
    title: "Thank you.",
    message: "Your payment was confirmed.",
  },
  withdrawal: {
    eyebrow: "Withdrawal complete",
    title: "Your Pi is home.",
    message: "It has left GreenHaven and been sent to your Pi wallet.",
  },
  membership: {
    eyebrow: "Membership active",
    title: "Welcome to the inner circle.",
    message: "Your plan is active and its benefits are ready.",
  },
  registration: {
    eyebrow: "Account created",
    title: "Welcome to GreenHaven.",
    message: "Your haven is ready. Take a look around.",
  },
  login: {
    eyebrow: "Signed in",
    title: "Welcome back.",
    message: "",
  },
  received: {
    eyebrow: "Funds received",
    title: "You received funds.",
    message: "",
  },
}

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return ""
  // Strip control characters and collapse whitespace; the text is rendered as plain text only.
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max)
}

/** Validate untrusted event detail into a safe, fully-populated moment (or null). */
export function normalizeSuccessMoment(raw: unknown): SuccessMoment | null {
  if (!raw || typeof raw !== "object") return null
  const d = raw as Record<string, unknown>
  const kind = KINDS.find((k) => k === d.kind)
  if (!kind) return null
  const key = clean(d.key, 120) || kind
  const copy = DEFAULT_COPY[kind]
  const amount = typeof d.amountValue === "number" && Number.isFinite(d.amountValue) && d.amountValue >= 0 ? d.amountValue : null
  const decimals = typeof d.amountDecimals === "number" && d.amountDecimals >= 0 && d.amountDecimals <= 7 ? Math.floor(d.amountDecimals) : 2
  return {
    kind,
    key,
    emblem: emblemForKind(kind),
    eyebrow: clean(d.eyebrow, 48) || copy.eyebrow,
    title: clean(d.title, 80) || copy.title,
    message: clean(d.message, 180) || copy.message,
    amountValue: amount,
    amountUnit: clean(d.amountUnit, 8),
    amountDecimals: decimals,
    detail: clean(d.detail, 90),
    variant: kind === "login" ? "brief" : kind === "received" ? "banner" : "moment",
  }
}

/** Ask the host to show a success moment. Safe to call anywhere on the client; never throws. */
export function celebrate(input: SuccessMomentInput): void {
  if (typeof window === "undefined") return
  try {
    window.dispatchEvent(new CustomEvent(SUCCESS_MOMENT_EVENT, { detail: input }))
  } catch {
    /* A celebration is never allowed to break the flow that triggered it. */
  }
}

/** First word of a display name, for warm but short greetings. */
export function firstNameOf(name: unknown): string {
  const n = clean(name, 60)
  if (!n) return ""
  return n.split(" ")[0].replace(/^@/, "")
}
