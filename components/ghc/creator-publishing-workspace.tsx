"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"
import { CalendarClock, RefreshCw, Send, XCircle } from "lucide-react"
import { secureHex } from "@/lib/secure-id"

type ScheduledPost = { id: string; postId: string; scheduledFor: string; status: string; createdAt?: string; publishedAt?: string | null; lastErrorCode?: string | null; payload?: { content?: string } }

function localDateTimeInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function CreatorPublishingWorkspace() {
  const [content, setContent] = useState("")
  const [idempotencyKey, setIdempotencyKey] = useState(() => `creator_schedule_${secureHex(16)}`)
  const [scheduledFor, setScheduledFor] = useState(() => localDateTimeInput(new Date(Date.now() + 60 * 60_000)))
  const [visibility, setVisibility] = useState("public")
  const [items, setItems] = useState<ScheduledPost[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [available, setAvailable] = useState(true)
  const minDateTime = localDateTimeInput(new Date(Date.now() + 5 * 60_000))

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/social/creator/scheduled-posts", { credentials: "include", cache: "no-store" })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true || data?.durable !== true || !Array.isArray(data.schedules)) {
        setAvailable(false); setItems([]); return
      }
      setAvailable(true); setItems(data.schedules as ScheduledPost[])
    } catch { setAvailable(false); setItems([]) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { void load() }, [load])

  const schedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving || !content.trim()) return
    setSaving(true); setMessage("")
    try {
      const response = await fetch("/api/social/creator/scheduled-posts", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), scheduledFor: new Date(scheduledFor).toISOString(), visibility, idempotencyKey }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true) {
        setMessage(data?.error === "SCHEDULE_TIME_OUT_OF_RANGE" ? "Choose a time at least five minutes ahead and within 90 days." : data?.error === "SCHEDULER_UNAVAILABLE" || data?.error === "SCHEDULE_WRITE_UNAVAILABLE" ? "Scheduling is not available yet. The durable database migration and worker setup are still required." : String(data?.error || "Could not schedule this post."))
        return
      }
      setContent(""); setIdempotencyKey(`creator_schedule_${secureHex(16)}`); setMessage("Post scheduled successfully. It will publish when the server dispatcher is active.")
      await load()
    } catch { setMessage("Network error. Your post was not scheduled.") }
    finally { setSaving(false) }
  }

  const cancel = async (id: string) => {
    setMessage("")
    try {
      const response = await fetch(`/api/social/creator/scheduled-posts?id=${encodeURIComponent(id)}`, { method: "DELETE", credentials: "include" })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true) { setMessage(String(data?.error || "Could not cancel this schedule.")); return }
      setMessage("Scheduled post cancelled."); await load()
    } catch { setMessage("Network error. Could not cancel the schedule.") }
  }

  return <section className="space-y-3 rounded-2xl border border-border bg-card p-4" aria-label="Creator publishing workspace">
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-2"><CalendarClock size={18} className="mt-0.5 text-primary"/><div><h3 className="text-sm font-bold">Publishing workspace</h3><p className="text-[10px] leading-4 text-muted-foreground">Schedule personal-feed posts and track their server-side publishing status</p></div></div>
      <button type="button" onClick={() => void load()} disabled={loading} aria-label="Refresh scheduled posts" className="gh-hit-44 flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted disabled:opacity-50"><RefreshCw size={15} className={loading ? "animate-spin" : ""}/></button>
    </div>
    <form onSubmit={schedule} className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3">
      <label className="block text-xs font-semibold">Post content<textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={5000} rows={4} required placeholder="Write something useful for your audience…" className="mt-1 block w-full rounded-xl border border-border bg-background p-3 text-sm"/></label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block text-xs font-semibold">Publish date and time<input type="datetime-local" min={minDateTime} value={scheduledFor} onChange={(event) => setScheduledFor(event.target.value)} required className="mt-1 min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"/></label>
        <label className="block text-xs font-semibold">Audience<select value={visibility} onChange={(event) => setVisibility(event.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"><option value="public">Public</option><option value="followers">Followers</option><option value="mutuals">Mutuals</option><option value="private">Only me</option></select></label>
      </div>
      <div className="flex items-center justify-between gap-2"><p className="text-[10px] text-muted-foreground">Text-only scheduling in this release. Media and community scheduling remain disabled until their ownership checks are integrated.</p><button type="submit" disabled={saving || !content.trim() || !available} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-50"><Send size={13}/>{saving ? "Scheduling…" : "Schedule post"}</button></div>
    </form>
    {!available ? <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-muted-foreground">Durable scheduling is awaiting its reviewed database migration and configured server dispatcher. No local timer will pretend to publish a post.</p> : null}
    {message ? <p role="status" className="text-xs text-muted-foreground">{message}</p> : null}
    <div className="space-y-2">
      <div className="flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Scheduled and recent posts</p><span className="text-[10px] tabular-nums text-muted-foreground">{items.length}</span></div>
      {loading ? <p className="text-xs text-muted-foreground">Loading publishing history…</p> : items.length === 0 ? <p className="text-xs text-muted-foreground">No scheduled posts found.</p> : <ul className="space-y-2">{items.map((item) => <li key={item.id} className="flex items-start gap-2 rounded-xl border border-border/70 p-3"><div className="min-w-0 flex-1"><p className="line-clamp-2 text-xs font-semibold">{item.payload?.content || "Media post"}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.scheduledFor ? new Date(item.scheduledFor).toLocaleString() : "Time unavailable"} · <span className="capitalize">{item.status}</span></p>{item.lastErrorCode ? <p className="mt-1 text-[10px] text-amber-700">{item.lastErrorCode}</p> : null}</div>{item.status === "pending" ? <button type="button" onClick={() => void cancel(item.id)} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-border px-3 text-[10px] font-semibold"><XCircle size={12}/>Cancel</button> : null}</li>)}</ul>}
    </div>
  </section>
}
