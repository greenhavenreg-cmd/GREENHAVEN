"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Activity, RefreshCw, Send } from "lucide-react"

type EventRow = { id: string; actorUserId: string; action: string; targetType: string; targetId: string | null; details: Record<string, unknown>; createdAt: string }

export function ResearchWorkspaceActivity({ projectId, canWrite }: { projectId: string; canWrite: boolean }) {
  const [events, setEvents] = useState<EventRow[]>([])
  const [note, setNote] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [unavailable, setUnavailable] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/research/projects/${projectId}/workspace`, { credentials: "include", cache: "no-store" })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true || !Array.isArray(data.events)) throw new Error("WORKSPACE_UNAVAILABLE")
      setEvents(data.events as EventRow[]); setUnavailable(false)
    } catch { setEvents([]); setUnavailable(true) }
    finally { setLoading(false) }
  }, [projectId])

  useEffect(() => { void load() }, [load])

  const addNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canWrite || saving || note.trim().length < 3) return
    setSaving(true); setMessage("")
    try {
      const response = await fetch(`/api/research/projects/${projectId}/workspace`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note: note.trim() }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data?.ok !== true) { setMessage(String(data?.error || "Could not save workspace note.")); return }
      setNote(""); setMessage("Team note added."); await load()
    } catch { setMessage("Network error. The note was not saved.") }
    finally { setSaving(false) }
  }

  const title = (action: string) => action === "workspace.note" ? "Team note" : action.replaceAll(".", " · ").replaceAll("_", " ")

  return <section className="space-y-3 rounded-2xl border border-border bg-card p-4" aria-label="Collaborative research workspace">
    <div className="flex items-start justify-between gap-3"><div className="flex items-start gap-2"><Activity size={18} className="mt-0.5 text-emerald-700"/><div><h3 className="text-sm font-bold">Team workspace</h3><p className="text-[10px] text-muted-foreground">Shared project notes and a recent activity trail for authorised collaborators</p></div></div><button type="button" onClick={() => void load()} disabled={loading} aria-label="Refresh workspace activity" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/></button></div>
    {canWrite ? <form onSubmit={addNote} className="space-y-2"><label className="block text-xs font-semibold">Add a team note<textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1200} rows={3} placeholder="Record a decision, research question or next action…" className="mt-1 block w-full rounded-xl border border-border bg-background p-3 text-sm"/></label><div className="flex items-center justify-between gap-2"><p className="text-[10px] text-muted-foreground">Do not include respondent names, contact details or sensitive raw answers.</p><button type="submit" disabled={saving || note.trim().length < 3} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-700 px-3 text-xs font-bold text-white disabled:opacity-50"><Send size={12}/>{saving ? "Saving…" : "Add note"}</button></div></form> : <p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">Read-only workspace. An owner or editor can add shared notes.</p>}
    {message ? <p role="status" className="text-xs text-muted-foreground">{message}</p> : null}
    {unavailable ? <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">Workspace activity is temporarily unavailable. Existing research data is unaffected.</p> : loading ? <p className="text-xs text-muted-foreground">Loading team activity…</p> : events.length === 0 ? <p className="text-xs text-muted-foreground">No shared notes or recorded activity yet.</p> : <ol className="max-h-80 space-y-2 overflow-y-auto">{events.map((event) => <li key={event.id} className="rounded-xl border border-border/70 bg-muted/20 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold capitalize">{title(event.action)}</p><time className="text-[10px] text-muted-foreground">{event.createdAt ? new Date(event.createdAt).toLocaleString() : "Time unavailable"}</time></div>{typeof event.details?.note === "string" ? <p className="mt-2 whitespace-pre-wrap text-xs leading-5">{event.details.note}</p> : event.action === "report.exported" ? <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-background/70 p-2 text-[10px] text-muted-foreground sm:grid-cols-3"><p>Report: <strong className="text-foreground">Advanced cross-tab CSV</strong></p><p>Coverage: <strong className="text-foreground">{String(event.details?.coverage || "unknown")}</strong></p><p>Responses analysed: <strong className="text-foreground">{Number(event.details?.responseRows || 0).toLocaleString()}</strong></p><p>Disclosure threshold: <strong className="text-foreground">{String(event.details?.minimumCell || "—")}</strong></p><p>Questions: <strong className="text-foreground">{String(event.details?.questionCount || "—")}</strong></p><p>As of: <strong className="text-foreground">{event.details?.asOf ? new Date(String(event.details.asOf)).toLocaleString() : "—"}</strong></p></div> : <p className="mt-1 break-all text-[10px] text-muted-foreground">{event.targetType.replaceAll("_", " ")} {event.targetId ? `· ${event.targetId.slice(0, 24)}` : ""}</p>}<p className="mt-2 text-[10px] text-muted-foreground">Actor: {event.actorUserId}</p></li>)}</ol>}
  </section>
}
