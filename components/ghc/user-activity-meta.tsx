"use client"

import { useEffect, useState } from "react"
import { subscribeUserPresence, type UserPresenceSnapshot } from "@/lib/presence/presence-client"

function validTimestamp(value: number | string | null | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value < 10_000_000_000 ? value * 1000 : value
  if (typeof value === "string" && value.trim()) {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function relativeLabel(timestamp: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000))
  if (seconds < 45) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? "1 day ago" : `${days} days ago`
  const months = Math.floor(days / 30)
  if (months < 12) return months === 1 ? "1 month ago" : `${months} months ago`
  const years = Math.floor(days / 365)
  return years <= 1 ? "1 year ago" : `${years} years ago`
}

export function ContentTimestamp({ value, prefix }: { value: number | string | null | undefined; prefix: "Posted" | "Listed" | "Updated" }) {
  const timestamp = validTimestamp(value)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!timestamp) return
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [timestamp])
  if (!timestamp) return null
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return null
  const absolute = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date)
  return <time dateTime={date.toISOString()} title={absolute} className="text-[11px] font-medium text-muted-foreground">{prefix} {relativeLabel(timestamp, now)}</time>
}

function presencePresentation(snapshot: UserPresenceSnapshot, now: number) {
  if (snapshot.online) return { label: "Active now", dot: "bg-emerald-500", tone: "text-emerald-700 dark:text-emerald-300", title: "Online now" }
  if (!snapshot.lastSeenAt) return { label: "Offline", dot: "bg-rose-500", tone: "text-muted-foreground", title: "Offline" }
  const age = Math.max(0, now - snapshot.lastSeenAt)
  const label = `Active ${relativeLabel(snapshot.lastSeenAt, now)}`
  if (age <= 60 * 60 * 1000) return { label, dot: "bg-sky-500", tone: "text-sky-700 dark:text-sky-300", title: "Recently active" }
  if (age <= 24 * 60 * 60 * 1000) return { label, dot: "bg-slate-400", tone: "text-muted-foreground", title: "Inactive" }
  return { label: `Last active ${relativeLabel(snapshot.lastSeenAt, now)}`, dot: "bg-rose-500", tone: "text-muted-foreground", title: "Offline" }
}

export function UserPresenceIndicator({ userId, isSelf = false, dotOnly = false, className = "" }: {
  userId: string
  isSelf?: boolean
  dotOnly?: boolean
  className?: string
}) {
  const [snapshot, setSnapshot] = useState<UserPresenceSnapshot | null>(null)
  const [selfOnline, setSelfOnline] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (isSelf) return
    setSnapshot(null)
    let unsubscribe = subscribeUserPresence(userId, setSnapshot)
    const refresh = setInterval(() => {
      unsubscribe()
      unsubscribe = subscribeUserPresence(userId, setSnapshot)
    }, 45_000)
    return () => {
      clearInterval(refresh)
      unsubscribe()
    }
  }, [userId, isSelf])
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!isSelf) return
    const heartbeat = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return
      void fetch("/api/messaging/presence", { method: "POST", credentials: "include", cache: "no-store" }).then((response) => setSelfOnline(response.ok)).catch(() => setSelfOnline(false))
    }
    heartbeat()
    const timer = setInterval(heartbeat, 30_000)
    document.addEventListener("visibilitychange", heartbeat)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", heartbeat)
    }
  }, [isSelf])
  if (isSelf) {
    if (!selfOnline) return null
    const presentation = { label: "Active now", dot: "bg-emerald-500", tone: "text-emerald-700 dark:text-emerald-300", title: "Online now" }
    return <span className={`inline-flex items-center gap-1.5 ${className}`} title={presentation.title} aria-label={presentation.label}>
      <span className={`h-2 w-2 shrink-0 rounded-full ring-2 ring-background ${presentation.dot}`} />
      {!dotOnly ? <span className={presentation.tone}>{presentation.label}</span> : null}
    </span>
  }
  // A missing snapshot can mean privacy-hidden or temporarily unavailable. Never expose it as offline.
  if (!snapshot) return null
  const presentation = presencePresentation(snapshot, now)
  return <span className={`inline-flex items-center gap-1.5 ${className}`} title={presentation.title} aria-label={presentation.label}>
    <span className={`h-2 w-2 shrink-0 rounded-full ring-2 ring-background ${presentation.dot}`} />
    {!dotOnly ? <span className={presentation.tone}>{presentation.label}</span> : null}
  </span>
}
