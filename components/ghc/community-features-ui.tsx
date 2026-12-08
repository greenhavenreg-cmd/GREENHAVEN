"use client"

import { useEffect, useState } from "react"
import { Bell, Calendar, CheckCircle2, ChevronRight, Clock, FileText, Heart, MapPin, MessageSquare, Pencil, Pin, Share2, ThumbsUp, Trash2, Users, X } from "lucide-react"
import type {
  Announcement,
  Poll,
  ScheduledEvent,
  PinnedResource,
  CommunityGuideline,
  WelcomeMessage,
} from "@/lib/community-features-engine"
import { formatEventDate, getUpcomingEvents, getActivePolls } from "@/lib/community-features-engine"
import { safeCommunityResourceUrl } from "@/lib/domains/adapters/community-participation-hub"
import { safeCommunityCount, safeCommunityCountTotal } from "@/lib/active-upgrades/community"

// Announcements Component
export function AnnouncementCard({ announcement, onDismiss, onDelete, onPin, onEdit }: { announcement: Announcement; onDismiss?: () => void; onDelete?: () => void; onPin?: (pinned: boolean) => void; onEdit?: (input: { title: string; content: string; type: Announcement["type"] }) => Promise<boolean> }) {
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(announcement.title)
  const [editContent, setEditContent] = useState(announcement.content)
  const [editType, setEditType] = useState<Announcement["type"]>(announcement.type)
  const [editBusy, setEditBusy] = useState(false)
  const [editError, setEditError] = useState(false)
  const [deleteArmed, setDeleteArmed] = useState(false)
  const type = ["info", "important", "celebration", "maintenance"].includes(announcement.type) ? announcement.type : "info"
  const typeLabels = { info: "Update", important: "Important", celebration: "Celebration", maintenance: "Maintenance" }
  const createdAt = Number.isFinite(Number(announcement.createdAt)) && Number(announcement.createdAt) > 0 ? new Date(Number(announcement.createdAt)) : null
  const typeStyles = {
    info: "border-border/70 bg-card text-foreground",
    important: "border-amber-300/70 bg-amber-50/60 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100",
    celebration: "border-violet-200/70 bg-violet-50/50 text-violet-950 dark:border-violet-900/50 dark:bg-violet-950/15 dark:text-violet-100",
    maintenance: "border-slate-300/70 bg-slate-50/70 text-slate-900 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-100",
  }
  return (
    <article className={`rounded-2xl border p-3.5 shadow-[var(--gh-card-shadow)] ${typeStyles[type]}`} aria-label={`${typeLabels[type]} announcement`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background/80 text-muted-foreground ring-1 ring-border/60" aria-hidden="true">
          {announcement.pinned ? <Pin size={16} /> : <Bell size={16} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{typeLabels[type]}</span>
            {announcement.pinned ? <span className="inline-flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground ring-1 ring-border/60"><Pin size={10} /> Pinned</span> : null}
            {createdAt && Number.isFinite(createdAt.getTime()) ? (
              <time className="ml-auto text-[10px] text-muted-foreground" dateTime={createdAt.toISOString()}>{new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(createdAt)}</time>
            ) : null}
          </div>
          <h3 className="mt-1 text-[13px] font-bold leading-5">{announcement.title}</h3>
          {editing && onEdit ? (
            <form className="mt-2 grid gap-2" onSubmit={async (event) => { event.preventDefault(); if (editBusy || !editTitle.trim() || !editContent.trim()) return; setEditBusy(true); setEditError(false); try { const ok = await onEdit({ title: editTitle.trim(), content: editContent.trim(), type: editType }); if (ok) setEditing(false); else setEditError(true) } catch { setEditError(true) } finally { setEditBusy(false) } }}>
              <input aria-label="Announcement title" maxLength={160} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className="min-h-10 rounded-lg border border-border bg-background px-2 text-sm" required />
              <textarea aria-label="Announcement content" maxLength={10000} value={editContent} onChange={(event) => setEditContent(event.target.value)} className="rounded-lg border border-border bg-background px-2 py-2 text-sm" rows={4} required />
              <select aria-label="Announcement type" value={editType} onChange={(event) => setEditType(event.target.value as Announcement["type"])} className="min-h-9 rounded-lg border border-border bg-background px-2 text-xs"><option value="info">Update</option><option value="important">Important</option><option value="celebration">Celebration</option><option value="maintenance">Maintenance</option></select>
              {editError ? <p className="text-xs text-rose-700" role="alert">Announcement edit was not saved.</p> : null}
              <div className="flex gap-2"><button type="submit" disabled={editBusy} className="min-h-9 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground disabled:opacity-60">{editBusy ? "Saving…" : "Save changes"}</button><button type="button" onClick={() => { setEditing(false); setEditError(false); setEditTitle(announcement.title); setEditContent(announcement.content); setEditType(announcement.type) }} className="min-h-9 rounded-lg border border-border px-3 text-xs">Cancel</button></div>
            </form>
          ) : <p className="mt-1 whitespace-pre-wrap break-words text-[12px] leading-[1.6] text-current/80">{announcement.content}</p>}
        </div>
        {onEdit && !editing ? <button type="button" onClick={() => setEditing(true)} className="gh-hit-44 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-background/80" aria-label="Edit announcement"><Pencil size={15} /></button> : null}
        {onPin ? (
          <button type="button" onClick={() => onPin(!announcement.pinned)} className="gh-hit-44 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-background/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" aria-label={announcement.pinned ? "Unpin announcement" : "Pin announcement"}>
            <Pin size={15} />
          </button>
        ) : null}
        {onDelete ? (
          <>
            <button type="button" onClick={() => { if (deleteArmed) { onDelete?.(); setDeleteArmed(false) } else setDeleteArmed(true) }} className="gh-hit-44 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" aria-label={deleteArmed ? "Confirm delete announcement" : "Delete announcement"}>
              {deleteArmed ? <span className="text-[10px] font-bold">Confirm</span> : <Trash2 size={15} />}
            </button>
            {deleteArmed ? <button type="button" onClick={() => setDeleteArmed(false)} className="min-h-9 rounded-lg border border-border px-2 text-[10px]">Keep</button> : null}
          </>
        ) : onDismiss ? (
          <button type="button" onClick={onDismiss} className="gh-hit-44 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-background/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" aria-label="Dismiss announcement">
            <X size={15} />
          </button>
        ) : null}
      </div>
    </article>
  )
}

// Polls Component
export function PollCard({
  poll,
  onVote,
  userVoted,
}: {
  poll: Poll
  onVote?: (optionId: string) => Promise<boolean> | boolean
  userVoted?: string[]
}) {
  const seenOptionIds = new Set<string>()
  const options = (Array.isArray(poll.options) ? poll.options : [])
    .filter((option) => {
      if (!option || typeof option.id !== "string" || typeof option.text !== "string") return false
      const id = option.id.trim()
      const label = option.text.trim()
      if (!id || id.length > 120 || !label || seenOptionIds.has(id)) return false
      seenOptionIds.add(id)
      return true
    })
    .map((option) => ({ ...option, id: option.id.trim(), text: option.text.trim().slice(0, 300) }))
    .slice(0, 20)
  const [voteBusy, setVoteBusy] = useState(false)
  const [localVotedOption, setLocalVotedOption] = useState<string | null>(null)
  const [voteError, setVoteError] = useState(false)
  const confirmedVotedOption = Array.isArray(userVoted) && typeof userVoted[0] === "string"
    ? userVoted[0]
    : null
  useEffect(() => {
    setLocalVotedOption(confirmedVotedOption)
    setVoteError(false)
  }, [poll.id, confirmedVotedOption])
  const totalVotes = safeCommunityCountTotal(options.map((option) => option.votes))
  const rawStatus = typeof poll.status === "string" ? poll.status.trim().toLowerCase() : ""
  const status = ["active", "closed", "draft", "archived"].includes(rawStatus) ? rawStatus : "unavailable"
  const hasVoted = Boolean(localVotedOption || userVoted?.length)
  const isActive = status === "active" && typeof onVote === "function" && !hasVoted
  const submitVote = async (optionId: string) => {
    if (!isActive || voteBusy || !onVote) return
    setVoteBusy(true)
    setVoteError(false)
    try {
      const result = await onVote(optionId)
      if (result === true) setLocalVotedOption(optionId)
      else setVoteError(true)
    } catch {
      setVoteError(true)
    } finally {
      setVoteBusy(false)
    }
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200">
      <div className="flex items-start gap-2 mb-3">
        <div className="text-lg">📊</div>
        <div className="flex-1">
          <h3 className="font-semibold text-sm text-foreground">{poll.question}</h3>
          <p className="text-xs text-muted-foreground mt-0.5" aria-live="polite">{totalVotes.toLocaleString()} votes</p>
        </div>
      </div>

      <div className="space-y-2">
        {options.map((option) => {
          const safeVotes = safeCommunityCount(option.votes)
          const percentage = totalVotes > 0 ? Math.min(100, Math.max(0, (safeVotes / totalVotes) * 100)) : 0
          const userVotedThis = userVoted?.includes(option.id) === true || localVotedOption === option.id

          return (
            <button type="button"
              key={option.id}
              onClick={() => void submitVote(option.id)}
              disabled={!isActive || voteBusy}
              aria-pressed={userVotedThis}
              aria-label={`${option.text}, ${safeVotes} votes, ${Math.round(percentage)} percent${userVotedThis ? ", selected" : ""}`}
              className={`w-full text-left p-2 rounded-lg border transition ${
                userVotedThis
                  ? "bg-blue-100 border-blue-400"
                  : "bg-white border-border/70 hover:border-blue-300 disabled:opacity-60"
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{option.text}</p>
                  <div className="w-full bg-muted rounded-full h-2 mt-1 overflow-hidden">
                    <div
                      role="progressbar"
                      aria-label={`${option.text} vote share`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(percentage)}
                      className={`h-full transition-all ${userVotedThis ? "bg-[var(--gh-green)]" : "bg-emerald-300 dark:bg-emerald-800"}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs font-semibold text-muted-foreground flex-shrink-0 w-8 text-right">
                  {safeVotes}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      {voteBusy ? <p className="mt-2 text-xs text-muted-foreground" role="status">Submitting vote…</p> : null}
      {voteError ? <p className="mt-2 text-xs text-rose-700 dark:text-rose-300" role="alert">Vote was not saved. Refresh and try again.</p> : null}
      {hasVoted ? <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300" role="status">Your vote has been recorded.</p> : null}
      {status !== "active" ? (
        <p className="text-xs text-muted-foreground mt-3 text-center">Poll is {status}</p>
      ) : null}
    </div>
  )
}

// Events Component
export function EventCard({ event, onAttend, onSetRsvp, onCancel, onRestore }: {
  event: ScheduledEvent & { rsvpStatus?: string | null }
  onAttend?: (attending: boolean) => Promise<boolean> | boolean | void
  onSetRsvp?: (status: "going" | "maybe" | "declined") => Promise<boolean> | boolean | void
  onCancel?: () => Promise<boolean> | boolean
  onRestore?: () => Promise<boolean> | boolean
}) {
  const [rsvpStatus, setRsvpStatus] = useState<"going" | "maybe" | "declined" | null>(
    event.rsvpStatus === "going" || event.rsvpStatus === "maybe" || event.rsvpStatus === "declined" ? event.rsvpStatus : null,
  )
  const [busy, setBusy] = useState(false)
  const [rsvpError, setRsvpError] = useState(false)
  const [cancelBusy, setCancelBusy] = useState(false)
  const [cancelError, setCancelError] = useState(false)
  const [cancelArmed, setCancelArmed] = useState(false)
  const safeVirtualLink = safeCommunityResourceUrl(event.virtualLink)
  const eventStatus = String(event.status || "")

  useEffect(() => {
    setRsvpStatus(event.rsvpStatus === "going" || event.rsvpStatus === "maybe" || event.rsvpStatus === "declined" ? event.rsvpStatus : null)
    setRsvpError(false)
  }, [event.id, event.rsvpStatus])

  const updateRsvp = async (next: "going" | "maybe" | "declined") => {
    if (busy || (!onSetRsvp && !onAttend)) return
    setBusy(true)
    setRsvpError(false)
    try {
      const result = onSetRsvp
        ? await onSetRsvp(next)
        : await onAttend?.(next === "going")
      if (result === false) setRsvpError(true)
      else setRsvpStatus(next)
    } catch {
      setRsvpError(true)
    } finally {
      setBusy(false)
    }
  }

  const rsvpOptions: Array<{ value: "going" | "maybe" | "declined"; label: string }> = onSetRsvp
    ? [
        { value: "going", label: "Going" },
        { value: "maybe", label: "Maybe" },
        { value: "declined", label: "Not going" },
      ]
    : [
        { value: "going", label: "Going" },
        { value: "declined", label: "Not going" },
      ]

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-base dark:bg-emerald-950/40" aria-hidden>📅</div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-foreground">{event.title}</h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{formatEventDate(event)}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold capitalize text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100">{event.status}</span>
      </div>

      {event.description ? <p className="mb-3 text-[13px] leading-relaxed text-muted-foreground">{event.description}</p> : null}
      <div className="mb-3 space-y-1 text-xs text-muted-foreground">
        {event.location ? <div className="flex items-center gap-2"><MapPin size={14} /><span>{event.location}</span></div> : null}
        {safeVirtualLink ? <div className="flex items-center gap-2"><Users size={14} /><a href={safeVirtualLink} target="_blank" rel="noopener noreferrer nofollow" className="text-blue-600 hover:underline">Join Virtual Meeting</a></div> : null}
        {event.attendees ? <div className="flex items-center gap-2"><Users size={14} /><span>{event.attendees.length} attending</span></div> : null}
      </div>

      {onSetRsvp || onAttend ? (
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={`RSVP for ${event.title}`}>
          {rsvpOptions.map((option) => (
            <button key={option.value} type="button" onClick={() => void updateRsvp(option.value)} disabled={busy}
              aria-pressed={rsvpStatus === option.value}
              className={`min-h-10 rounded-xl border px-2 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-60 ${rsvpStatus === option.value ? "border-emerald-600 bg-emerald-600 text-white" : "border-border bg-background text-foreground hover:border-emerald-400"}`}>
              {busy && rsvpStatus !== option.value ? "Saving…" : option.label}
            </button>
          ))}
        </div>
      ) : null}
      {busy ? <p className="mt-2 text-xs text-muted-foreground" role="status">Saving your RSVP…</p> : null}
      {rsvpError ? <p className="mt-2 text-xs text-rose-700 dark:text-rose-300" role="alert">Your RSVP was not saved. Please retry.</p> : null}
      {((onCancel && eventStatus !== "cancelled" && eventStatus !== "ended") || (onRestore && eventStatus === "cancelled")) ? (
        <div className="mt-3 border-t border-border/70 pt-2">
          {onCancel && eventStatus !== "cancelled" && eventStatus !== "ended" ? (
            <>
              <button type="button" disabled={cancelBusy} onClick={async () => { if (cancelBusy) return; if (!cancelArmed) { setCancelArmed(true); return } setCancelBusy(true); setCancelError(false); try { const ok = await onCancel?.(); if (ok === false) setCancelError(true); else setCancelArmed(false) } catch { setCancelError(true) } finally { setCancelBusy(false) } }} className="min-h-9 rounded-lg px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-950/30">{cancelBusy ? "Saving…" : cancelArmed ? "Confirm cancellation" : "Cancel event"}</button>
              {cancelArmed ? <button type="button" onClick={() => setCancelArmed(false)} className="ml-1 min-h-9 rounded-lg border border-border px-3 text-xs">Keep event</button> : null}
            </>
          ) : null}
          {onRestore && eventStatus === "cancelled" ? <button type="button" disabled={cancelBusy} onClick={async () => { if (cancelBusy) return; setCancelBusy(true); setCancelError(false); try { const ok = await onRestore?.(); if (ok === false) setCancelError(true) } catch { setCancelError(true) } finally { setCancelBusy(false) } }} className="min-h-9 rounded-lg px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 dark:text-emerald-300 dark:hover:bg-emerald-950/30">{cancelBusy ? "Saving…" : "Restore event"}</button> : null}
          {cancelError ? <p className="mt-1 text-xs text-rose-700 dark:text-rose-300" role="alert">Event change was not saved. Retry.</p> : null}
        </div>
      ) : null}
    </div>
  )
}

// Pinned Resources Component
export function PinnedResourceCard({ resource, onRemove, onPin }: { resource: PinnedResource; onRemove?: () => void; onPin?: (pinned: boolean) => void }) {
  const [removeArmed, setRemoveArmed] = useState(false)
  const safeResourceUrl = safeCommunityResourceUrl(resource.url)
  const resourceIcons = {
    document: "📄",
    link: "🔗",
    guide: "📖",
    template: "📋",
    media: "🎬",
  }

  return (
    <div className="bg-amber-50 rounded-lg p-3 border border-amber-200 flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-lg" aria-hidden>
        {resourceIcons[resource.resourceType as keyof typeof resourceIcons] || "📌"}
      </span>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-sm text-foreground">{resource.title}</h3>
        {resource.description ? <p className="text-xs text-muted-foreground mt-1">{resource.description}</p> : null}
        {typeof resource.content === "string" && resource.content.trim() ? (
          <details className="mt-2 rounded-lg border border-border/70 bg-background/70 px-2.5 py-2">
            <summary className="cursor-pointer text-xs font-semibold text-foreground">Read guide</summary>
            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{resource.content.slice(0, 20000)}</p>
          </details>
        ) : null}
        {safeResourceUrl && (
          <a
            href={safeResourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 hover:underline mt-1 block"
          >
            Open Resource →
          </a>
        )}
      </div>
      {onPin ? (
        <button type="button" onClick={() => onPin(!Boolean((resource as any).pinned))} className="gh-hit-44 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition hover:bg-amber-200" aria-label={(resource as any).pinned ? "Unpin resource" : "Pin resource"}>
          <Pin size={16} className="text-amber-700" />
        </button>
      ) : null}
      {onRemove && (
        <button type="button"
          onClick={() => { if (removeArmed) { onRemove?.(); setRemoveArmed(false) } else setRemoveArmed(true) }}
          className="gh-hit-44 flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl px-2 text-[10px] font-bold transition hover:bg-amber-200"
          aria-label={removeArmed ? `Confirm remove resource ${resource.title || "resource"}` : `Remove resource ${resource.title || "resource"}`}
        >
          {removeArmed ? "Confirm" : <X size={16} className="text-amber-700" />}
        </button>
      )}
    </div>
  )
}

// Welcome Message Component
export function WelcomeMessageBanner({ message }: { message: WelcomeMessage }) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  return (
    <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg p-4 border border-indigo-200 flex gap-3">
      <div className="text-2xl flex-shrink-0">👋</div>
      <div className="flex-1">
        <h2 className="font-semibold text-sm text-indigo-900 mb-2">Welcome to this group!</h2>
        <p className="text-sm text-indigo-800">{message.content}</p>
      </div>
      <button type="button"
        onClick={() => setDismissed(true)}
        className="p-1 hover:bg-indigo-200 rounded transition flex-shrink-0"
        aria-label="Dismiss"
      >
        <X size={16} className="text-indigo-600" />
      </button>
    </div>
  )
}

// Community Guidelines Component
export function GuidelinesCard({ guideline }: { guideline: CommunityGuideline }) {
  const categoryIcons = {
    behavior: "👥",
    content: "📝",
    technical: "⚙️",
    general: "📌",
  }

  const categoryColors = {
    behavior: "text-purple-700 bg-purple-50",
    content: "text-blue-700 bg-blue-50",
    technical: "text-orange-700 bg-orange-50",
    general: "text-foreground/90 bg-muted/40",
  }

  const safeCategory = Object.prototype.hasOwnProperty.call(categoryIcons, guideline.category) ? guideline.category : "general"
  const safePriority = guideline.priority === 1 || guideline.priority === 2 || guideline.priority === 3 ? guideline.priority : 3
  const priorityLabel = { 1: "Critical", 2: "Important", 3: "Nice to Know" }
  const priorityColors = {
    1: "text-red-700 bg-red-50",
    2: "text-amber-700 bg-amber-50",
    3: "text-green-700 bg-green-50",
  }

  return (
    <div className={`rounded-lg p-3 border ${categoryColors[safeCategory]}`}>
      <div className="flex items-start gap-2 mb-2">
        <span className="text-lg flex-shrink-0">{categoryIcons[safeCategory]}</span>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm">{guideline.title}</h3>
        </div>
      </div>
      <p className="text-sm opacity-80 mb-2">{guideline.content}</p>
      <span className={`inline-block text-xs font-semibold px-2 py-1 rounded ${priorityColors[safePriority]}`}>
        {priorityLabel[safePriority]}
      </span>
    </div>
  )
}

// Upcoming Events Summary
export function UpcomingEventsSummary({ events }: { events: ScheduledEvent[] }) {
  const upcoming = getUpcomingEvents(events, 3)

  if (upcoming.length === 0) return null

  return (
    <div className="bg-white rounded-lg border border-border/70 p-4">
      <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
        <Calendar size={16} />
        Upcoming Events
      </h3>
      <div className="space-y-2">
        {upcoming.map((event) => (
          <div key={event.id} className="flex items-start gap-2 text-sm">
            <span className="text-xs text-muted-foreground min-w-fit">
              {new Date(event.startsAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{event.title}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(event.startsAt).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <ChevronRight size={14} className="text-muted-foreground flex-shrink-0 mt-0.5" />
          </div>
        ))}
      </div>
    </div>
  )
}

// Active Polls Summary
export function ActivePollsSummary({ polls }: { polls: Poll[] }) {
  const active = getActivePolls(polls)

  if (active.length === 0) return null

  return (
    <div className="bg-white rounded-lg border border-border/70 p-4">
      <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
        <MessageSquare size={16} />
        Active Polls
      </h3>
      <div className="space-y-2">
        {active.slice(0, 3).map((poll) => (
          <div key={poll.id} className="flex items-start gap-2 text-sm">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{poll.question}</p>
              <p className="text-xs text-muted-foreground">
                {poll.options.reduce((sum, opt) => sum + opt.votes, 0)} votes
              </p>
            </div>
            <ChevronRight size={14} className="text-muted-foreground flex-shrink-0 mt-0.5" />
          </div>
        ))}
      </div>
    </div>
  )
}

// Community Stats
export function CommunityStats({
  memberCount,
  activeNow,
  lastWeekPosts,
}: {
  memberCount: number
  activeNow: number
  lastWeekPosts: number
}) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-3 border border-blue-200">
        <div className="text-2xl font-bold text-blue-600">{memberCount}</div>
        <div className="text-xs text-muted-foreground mt-1">Members</div>
      </div>
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-3 border border-green-200">
        <div className="text-2xl font-bold text-green-600">{activeNow}</div>
        <div className="text-xs text-muted-foreground mt-1">Active Now</div>
      </div>
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-3 border border-emerald-200">
        <div className="text-2xl font-bold text-emerald-700">{lastWeekPosts}</div>
        <div className="text-xs text-muted-foreground mt-1">Posts This Week</div>
      </div>
    </div>
  )
}
