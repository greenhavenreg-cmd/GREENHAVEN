"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, BriefcaseBusiness, GraduationCap, Search, RefreshCw, MapPin, Clock3, ExternalLink } from "lucide-react"
import { GHCSearchField } from "./filtering/ghc-search-field"

type DiscoveryRecord = { id: string; title: string; description?: string; organization?: string; location?: string; type?: string; url?: string; updatedAt?: string }
type Props = { kind: "jobs" | "education"; onBack: () => void }
type Payload = { ok?: boolean; error?: string; items?: DiscoveryRecord[]; jobs?: DiscoveryRecord[]; courses?: DiscoveryRecord[]; pagination?: { hasMore?: boolean; nextOffset?: number } }

export function JobsEducationDiscoveryScreen({ kind, onBack }: Props) {
  const isJobs = kind === "jobs"
  const [query, setQuery] = useState("")
  const [items, setItems] = useState<DiscoveryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sourceUnavailable, setSourceUnavailable] = useState(false)
  const [retry, setRetry] = useState(0)
  const endpoint = isJobs ? "/api/ecosystem/jobs" : "/api/ecosystem/courses"
  const load = useCallback(async (signal: AbortSignal) => {
    const params = new URLSearchParams({ limit: "30" })
    if (query.trim()) params.set("q", query.trim())
    try {
      const response = await fetch(`${endpoint}?${params}`, { credentials: "include", cache: "no-store", headers: { Accept: "application/json" }, signal })
      const payload = await response.json().catch(() => null) as Payload | null
      if (signal.aborted) return
      if (response.status === 404 || response.status === 501) { setItems([]); setSourceUnavailable(true); setError(null); return }
      if (!response.ok || payload?.ok !== true) throw new Error(payload?.error || `Could not load ${isJobs ? "job opportunities" : "courses"}`)
      const rows = Array.isArray(payload.items) ? payload.items : isJobs ? payload.jobs : payload.courses
      setItems(Array.isArray(rows) ? rows.filter((row) => row && typeof row.id === "string" && typeof row.title === "string") : [])
      setSourceUnavailable(false); setError(null)
    } catch (cause) { if (!signal.aborted) setError(cause instanceof Error ? cause.message : "A network error occurred") }
  }, [endpoint, isJobs, query])
  useEffect(() => { const controller = new AbortController(); setLoading(true); const timer = window.setTimeout(() => { void load(controller.signal).finally(() => { if (!controller.signal.aborted) setLoading(false) }) }, query.trim() ? 250 : 0); return () => { window.clearTimeout(timer); controller.abort() } }, [load, query, retry])
  const title = isJobs ? "Jobs & Opportunities" : "GH Education"
  const subtitle = isJobs ? "Find roles, internships and meaningful opportunities." : "Discover learning paths, courses and skills for your next step."
  const Icon = isJobs ? BriefcaseBusiness : GraduationCap
  return <div className="gh-discovery-screen flex h-full min-h-0 flex-col overflow-hidden bg-[var(--gh-ref-canvas)] text-foreground" data-gh-module={kind}>
    <header className="shrink-0 border-b border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)]/95 px-4 pb-4 pt-[max(.75rem,env(safe-area-inset-top,0px))] backdrop-blur-xl sm:px-6">
      <div className="flex min-h-11 items-center gap-3"><button type="button" onClick={onBack} aria-label="Back to services" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--gh-ref-line)] bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft size={18}/></button><div className="min-w-0 flex-1"><h1 className="truncate text-lg font-bold tracking-tight">{title}</h1><p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p></div><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon size={20}/></span></div>
      <label className="relative mt-4 block"><span className="sr-only">Search {isJobs ? "jobs" : "courses"}</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><GHCSearchField value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isJobs ? "Search roles, skills or organizations" : "Search courses or learning topics"} className="h-12 w-full rounded-xl border border-[var(--gh-ref-line)] bg-muted/35 pl-10 pr-3 text-sm focus-visible:ring-2 focus-visible:ring-primary" autoComplete="off" enterKeyHint="search"/></label>
    </header>
    <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 0px))" }}>
      <div className="mx-auto w-full max-w-5xl">
        <section className="gh-discovery-hero rounded-3xl border border-[var(--gh-ref-line)] p-5 sm:p-7"><span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"><Icon size={14}/>{isJobs ? "Career growth" : "Lifelong learning"}</span><h2 className="mt-4 max-w-2xl text-2xl font-black leading-tight tracking-tight sm:text-3xl">{isJobs ? "Your next opportunity starts here." : "Build skills that move you forward."}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{isJobs ? "Search verified opportunities when the jobs catalogue is connected. Applications should always show clear requirements and next steps." : "Explore real course information, learning outcomes and enrollment details as the course catalogue becomes available."}</p></section>
        <div className="mt-6 flex items-center justify-between gap-3"><div><h3 className="text-sm font-bold">{query.trim() ? "Search results" : isJobs ? "Available opportunities" : "Explore learning"}</h3><p className="mt-1 text-xs text-muted-foreground" role="status">{loading ? "Loading…" : `${items.length} ${isJobs ? "opportunities" : "courses"}`}</p></div><button type="button" onClick={() => setRetry((n) => n + 1)} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] px-3 text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/>Refresh</button></div>
        {error ? <div role="alert" className="mt-4 rounded-2xl border border-rose-500/25 bg-rose-500/5 p-4"><p className="text-sm font-semibold">We couldn’t load {isJobs ? "opportunities" : "courses"}.</p><p className="mt-1 text-sm text-muted-foreground">{error}</p><button type="button" onClick={() => setRetry((n) => n + 1)} className="mt-3 min-h-11 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground">Try again</button></div> : null}
        {!loading && !error && items.length > 0 ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{items.map((item) => <article key={item.id} data-gh-card="discovery-record" data-job-card={isJobs ? "true" : undefined} data-course-card={!isJobs ? "true" : undefined} className="rounded-2xl border border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] p-4 shadow-[var(--gh-card-shadow)]"><h4 className="text-base font-bold">{item.title}</h4>{item.organization ? <p className="mt-1 text-sm text-muted-foreground">{item.organization}</p> : null}{item.description ? <p className="mt-3 line-clamp-3 text-sm leading-5 text-muted-foreground">{item.description}</p> : null}<div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">{item.location ? <span className="inline-flex items-center gap-1"><MapPin size={13}/>{item.location}</span> : null}{item.type ? <span className="inline-flex items-center gap-1"><Clock3 size={13}/>{item.type}</span> : null}</div>{item.url ? <a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{isJobs ? "View opportunity" : "View course"}<ExternalLink size={14}/></a> : null}</article>)}</div> : null}
        {!loading && !error && (sourceUnavailable || items.length === 0) ? <section data-empty-state="discovery" className="mt-4 rounded-2xl border border-dashed border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] px-5 py-8 text-center sm:px-8"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Icon size={25}/></span><h4 className="mt-4 text-base font-bold">{sourceUnavailable ? (isJobs ? "Jobs catalogue not connected yet" : "Course catalogue not connected yet") : (query.trim() ? "No matching results" : (isJobs ? "No opportunities available yet" : "No courses available yet"))}</h4><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">{sourceUnavailable ? "This screen is ready, but the application does not currently expose the required catalogue API. No sample listings are shown as real data." : query.trim() ? "Try a different keyword or clear your search." : "There are no records to display from the connected source right now."}</p>{query.trim() ? <button type="button" onClick={() => setQuery("")} className="mt-4 min-h-11 rounded-xl border border-[var(--gh-ref-line)] px-4 text-sm font-semibold">Clear search</button> : null}</section> : null}
      </div>
    </main>
  </div>
}
