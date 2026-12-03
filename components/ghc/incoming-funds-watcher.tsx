"use client"

/**
 * RUN524 — Incoming funds.
 *
 * Shows a calm, non-blocking "Funds received" banner on whatever screen the person is on when the
 * SERVER has recorded an authenticated received-funds notification for them.
 *
 * Safety rules (see lib/incoming-funds.ts):
 *  - the only source is the authenticated /api/economy/notifications feed (server-created, deduped);
 *    nothing a client or another user can send can trigger it;
 *  - amounts/currency are validated; only GHC and Pi are shown; text is rendered as plain text;
 *  - first run seeds what already exists so history is never replayed; older items are ignored;
 *  - each notification is celebrated once, remembered per account in this browser;
 *  - arrivals in one poll are combined (one banner per currency), never a burst of banners;
 *  - notifications are NOT marked read here: the bell stays the source of truth.
 */

import { useEffect, useRef } from "react"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { celebrate } from "@/lib/success-moment"
import { planIncomingFundsMoments, type EconomyNotificationRow } from "@/lib/incoming-funds"

const POLL_MS = 20_000
const SEEN_CAP = 300

function seenKey(userId: string) {
  return `gh:funds-seen:${userId}`
}

function loadSeen(userId: string): Set<string> | null {
  try {
    const raw = window.localStorage.getItem(seenKey(userId))
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [])
  } catch {
    return null
  }
}

function saveSeen(userId: string, seen: Set<string>) {
  try {
    window.localStorage.setItem(seenKey(userId), JSON.stringify(Array.from(seen).slice(-SEEN_CAP)))
  } catch { /* storage unavailable: worst case a moment repeats after reload */ }
}

export function IncomingFundsWatcher() {
  const { authLifecycle } = usePiAuth()
  const verified = Boolean(authLifecycle?.serverVerified)
  const inFlight = useRef(false)

  useEffect(() => {
    if (!verified) return
    let cancelled = false

    const check = async () => {
      if (inFlight.current || document.visibilityState === "hidden") return
      inFlight.current = true
      try {
        const res = await fetch("/api/economy/notifications?unreadOnly=1&limit=25", {
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }).catch(() => null)
        if (!res || !res.ok || cancelled) return
        const body = (await res.json().catch(() => null)) as { ok?: boolean; items?: EconomyNotificationRow[]; userId?: string } | null
        if (!body || body.ok !== true || !Array.isArray(body.items)) return
        const userId = String(body.userId || "").trim()
        if (!userId) return

        const existing = loadSeen(userId)
        const seen = existing ?? new Set<string>()
        const plan = planIncomingFundsMoments(body.items, seen, Date.now(), existing === null)
        plan.markSeen.forEach((id) => seen.add(id))
        saveSeen(userId, seen)
        for (const moment of plan.moments) celebrate(moment)
        if (plan.moments.length) {
          try { window.dispatchEvent(new CustomEvent("ghc:wallet-refresh", { detail: { reason: "funds-received" } })) } catch { /* */ }
        }
      } finally {
        inFlight.current = false
      }
    }

    void check()
    const timer = window.setInterval(() => void check(), POLL_MS)
    const onVisible = () => { if (document.visibilityState === "visible") void check() }
    window.addEventListener("focus", onVisible)
    window.addEventListener("online", onVisible)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener("focus", onVisible)
      window.removeEventListener("online", onVisible)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [verified])

  return null
}
