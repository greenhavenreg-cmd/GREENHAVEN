"use client"

import { GHCSearchField } from "./filtering/ghc-search-field"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeft,
  Search,
  ChevronRight,
  Users,
  MessageCircle,
  ShoppingBag,
  HeartHandshake,
  GraduationCap,
  Clapperboard,
  Bus,
  Landmark,
  Sparkles,
  Wallet,
  Heart,
  Coins,
  ClipboardList,
  Building2,
  type LucideIcon,
} from "lucide-react"
import { openService, navigateTo } from "@/lib/navigation/navigate"
import { EventsDiscoveryScreen } from "@/components/ghc/events-discovery-screen"
import { JobsEducationDiscoveryScreen } from "@/components/ghc/jobs-education-discovery-screen"
import { TransportHospitalityDiscoveryScreen } from "@/components/ghc/transport-hospitality-discovery-screen"
import { ServicesDirectoryScreen } from "@/components/ghc/services-directory-screen"
import { CharityImpactScreen } from "@/components/ghc/charity-impact-screen"
import {
  SERVICE_CATEGORIES,
  searchServices,
  getServiceById,
  isInteractiveStatus,
  type EcosystemService,
  type ServiceStatus,
  type ServiceCategoryId,
} from "@/lib/navigation/service-registry"

const ICON_MAP: Record<string, LucideIcon> = {
  Users, MessageCircle, ShoppingBag, HeartHandshake, GraduationCap, Clapperboard,
  Bus, Landmark, Sparkles, Wallet, Heart, Coins, ClipboardList, Building2,
}

const CATEGORY_ICONS: Record<ServiceCategoryId, LucideIcon> = {
  social: Users,
  commerce: ShoppingBag,
  education: GraduationCap,
  research: ClipboardList,
  transport: Bus,
  hospitality: Building2,
  finance: Wallet,
  charity: HeartHandshake,
  media: Clapperboard,
  ai: Sparkles,
}

const CATEGORY_TONES: Record<ServiceCategoryId, string> = {
  social: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  commerce: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  education: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  research: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  transport: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  hospitality: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
  finance: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  charity: "bg-pink-500/10 text-pink-700 dark:text-pink-300",
  media: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300",
  ai: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
}

const CATEGORY_GRID = "gh-ecosystem-category-grid grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
const SERVICE_GRID = "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4"

function ServiceIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = ICON_MAP[name] || Sparkles
  return <Icon size={size} strokeWidth={2.1} aria-hidden />
}

function statusBadge(status: ServiceStatus, custom?: string) {
  if (custom) return { label: custom, className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" }
  if (status === "BETA") return { label: "Beta", className: "bg-amber-500/12 text-amber-700 dark:text-amber-300" }
  if (status === "COMING_SOON") return { label: "Coming soon", className: "bg-muted text-muted-foreground" }
  if (status === "UNAVAILABLE") return { label: "Unavailable", className: "bg-rose-500/10 text-rose-700 dark:text-rose-300" }
  return null
}

function CategoryCard({
  category,
  count,
  activeCount,
  preview,
  onClick,
}: {
  category: (typeof SERVICE_CATEGORIES)[number]
  count: number
  activeCount: number
  preview: string
  onClick: () => void
}) {
  const Icon = CATEGORY_ICONS[category.id]
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-[8.1rem] min-w-0 flex-col rounded-[1.45rem] border border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] p-3.5 text-left shadow-[var(--gh-card-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[var(--gh-ref-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:min-h-[8.1rem] sm:p-4"
      aria-label={`Open ${category.label}, ${count} services`}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span className={`flex h-11 w-11 items-center justify-center rounded-[1.05rem] ${CATEGORY_TONES[category.id]}`}>
          <Icon size={19} strokeWidth={2.1} aria-hidden />
        </span>
        <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-muted px-2 text-[10px] font-bold tabular-nums text-muted-foreground">{count}</span>
      </span>
      <span className="mt-3 flex w-full items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate text-[13px] font-bold tracking-[-0.015em] text-foreground sm:text-sm">{category.label}</span>
        <ChevronRight size={15} className="shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
      </span>
      <span className="mt-1 line-clamp-1 text-[10px] leading-4 text-muted-foreground">{preview || `${activeCount} available`}</span>
    </button>
  )
}

function ServiceCard({
  service,
  highlighted,
  onSelect,
}: {
  service: EcosystemService
  highlighted?: boolean
  onSelect: (service: EcosystemService) => void
}) {
  const interactive = isInteractiveStatus(service.status)
  const badge = statusBadge(service.status, service.badge)
  return (
    <button
      type="button"
      id={`eco-svc-${service.id}`}
      data-gh-service-card={service.id}
      onClick={() => onSelect(service)}
      disabled={service.status === "UNAVAILABLE"}
      aria-label={interactive ? `Open ${service.title}` : `${service.title}, ${badge?.label || service.status}`}
      className={`group flex min-h-[6.4rem] w-full min-w-0 flex-col justify-between rounded-[1.05rem] border p-3 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:min-h-[6.8rem] sm:p-3.5 ${
        highlighted
          ? "border-primary/40 bg-primary/[0.06] shadow-[var(--gh-card-shadow)] dark:bg-primary/10"
          : "border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] shadow-[var(--gh-card-shadow)] hover:border-primary/30 hover:shadow-[var(--gh-ref-shadow)]"
      } ${service.status === "UNAVAILABLE" ? "cursor-not-allowed opacity-60" : ""}`}
    >
      <span className="flex w-full min-w-0 items-start gap-2">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${interactive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
          <ServiceIcon name={service.icon} size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block line-clamp-2 text-[12px] font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-[13px]">{service.title}</span>
          <span className="mt-1 block line-clamp-1 text-[10px] leading-4 text-muted-foreground">{service.description}</span>
        </span>
      </span>
      <span className="mt-2 flex min-h-5 w-full items-center justify-between gap-1">
        {badge ? <span className={`rounded-full px-2 py-1 text-[10px] font-bold leading-none ${badge.className}`}>{badge.label}</span> : <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">Available</span>}
        {interactive ? <ChevronRight size={14} className="shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden /> : null}
      </span>
    </button>
  )
}

function ComingSoonPanel({ service, onBack }: { service: EcosystemService; onBack: () => void }) {
  return (
    <div className="gh-upcoming-service flex h-full min-h-0 flex-col overflow-x-hidden bg-[var(--gh-ref-canvas)]" data-release-status="coming-soon">
      <header className="flex min-h-[4.25rem] shrink-0 items-center gap-3 border-b border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)]/95 px-4 py-3 backdrop-blur-xl">
        <button type="button" onClick={onBack} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--gh-ref-line)] bg-card text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label="Back to services">
          <ArrowLeft size={18} />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-base font-bold tracking-tight text-foreground">{service.title}</h1>
        <span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">Coming soon</span>
      </header>
      <div className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto px-4 py-8 sm:py-12">
        <section className="w-full max-w-lg rounded-[1.6rem] border border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] p-6 text-center shadow-[var(--gh-ref-shadow)] sm:p-8" aria-labelledby="upcoming-service-title">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <ServiceIcon name={service.icon} size={29} />
          </span>
          <h2 id="upcoming-service-title" className="mt-5 text-xl font-bold tracking-tight text-foreground">{service.title}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{service.description}</p>
          <p className="mt-4 text-xs font-medium text-amber-700 dark:text-amber-300">This service is not available yet.</p>
          <button type="button" onClick={onBack} className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:brightness-[.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Browse services</button>
        </section>
      </div>
    </div>
  )
}

export function GreenHavenEcosystemScreen({
  onBack,
  initialFocus,
}: {
  onBack: () => void
  initialFocus?: string | null
}) {
  const [query, setQuery] = useState("")
  const [focusId, setFocusId] = useState<string | null>(initialFocus || null)
  const [activeCategory, setActiveCategory] = useState<ServiceCategoryId | null>(null)
  const [detailService, setDetailService] = useState<EcosystemService | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible") {
        try { window.dispatchEvent(new CustomEvent("ghc:ecosystem-refresh")) } catch { /* no-op */ }
      }
    }
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  useEffect(() => {
    if (!initialFocus) return
    setFocusId(initialFocus)
    const service = getServiceById(initialFocus)
    if (service) setActiveCategory(service.category)
  }, [initialFocus])

  useEffect(() => {
    if (!focusId) return
    const t = window.setTimeout(() => {
      document.getElementById(`eco-svc-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 80)
    return () => window.clearTimeout(t)
  }, [focusId, query, activeCategory])

  const filtered = useMemo(() => searchServices(query), [query])
  const isSearching = Boolean(query.trim())
  const selectedCategory = activeCategory ? SERVICE_CATEGORIES.find((category) => category.id === activeCategory) || null : null

  const categoryCards = useMemo(() => SERVICE_CATEGORIES.map((category) => {
    const services = filtered.filter((service) => service.category === category.id)
    const activeCount = services.filter((service) => isInteractiveStatus(service.status)).length
    return {
      category,
      services,
      activeCount,
      preview: services.slice(0, 2).map((service) => service.title).join(" · "),
    }
  }).filter((entry) => entry.services.length > 0), [filtered])

  const categoryServices = useMemo(
    () => filtered.filter((service) => !activeCategory || service.category === activeCategory),
    [filtered, activeCategory],
  )
  const servicesByCategory = useMemo(() => SERVICE_CATEGORIES.map((category) => ({
    ...category,
    services: categoryServices.filter((service) => service.category === category.id),
  })).filter((category) => category.services.length > 0), [categoryServices])

  const handleSelect = useCallback((service: EcosystemService) => {
    if (service.id === "events" || service.id === "services-ip" || service.id === "impact-history" || service.id === "jobs" || service.id === "education") {
      setFocusId(service.id)
      return
    }
    if (["transport", "logistics", "road", "rail", "air", "sea"].includes(service.id)) {
      setFocusId("transport")
      return
    }
    if (["hotels", "accommodation", "reservations", "travel"].includes(service.id)) {
      setFocusId("hospitality")
      return
    }
    if (service.id === "field-research") {
      window.location.assign("/field/studio")
      return
    }
    if (isInteractiveStatus(service.status)) {
      if (service.id === "marketplace") setFocusId("marketplace")
      openService(service.id)
      return
    }
    setDetailService(service)
  }, [])

  if (focusId === "events") return <EventsDiscoveryScreen onBack={() => setFocusId(null)} />
  if (focusId === "jobs") return <JobsEducationDiscoveryScreen kind="jobs" onBack={() => setFocusId(null)} />
  if (focusId === "education") return <JobsEducationDiscoveryScreen kind="education" onBack={() => setFocusId(null)} />
  if (focusId === "transport") return <TransportHospitalityDiscoveryScreen kind="transport" onBack={() => setFocusId(null)} />
  if (focusId === "hospitality") return <TransportHospitalityDiscoveryScreen kind="hospitality" onBack={() => setFocusId(null)} />
  if (focusId === "services-ip") return <ServicesDirectoryScreen onBack={() => setFocusId(null)} onOpenMarketplace={(listingId) => navigateTo("marketplace", { listingId })} />
  if (focusId === "impact-history") return <CharityImpactScreen onBack={() => setFocusId(null)} />
  if (detailService) return <ComingSoonPanel service={detailService} onBack={() => setDetailService(null)} />

  const searchingAcrossDirectory = isSearching
  const showFolders = !searchingAcrossDirectory && !activeCategory

  return (
    <div className="gh-ecosystem-directory flex h-full min-h-0 w-full max-w-full flex-col overflow-x-hidden bg-[var(--gh-ref-canvas)] text-foreground" data-gh-module="ecosystem" data-gh-experience="mainnet-run684">
      <header className="flex shrink-0 flex-col gap-3 border-b border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)]/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] backdrop-blur-xl sm:px-6">
        <div className="flex min-h-11 items-center gap-2">
          <button type="button" onClick={() => activeCategory ? setActiveCategory(null) : onBack()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={activeCategory ? "Back to categories" : "Back"}>
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold tracking-tight">{selectedCategory?.label || "Ecosystem"}</h1>
            <p className="truncate text-[11px] text-muted-foreground">{selectedCategory ? "Explore services" : "Explore GreenHaven services"}</p>
          </div>
          {selectedCategory ? <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">{categoryServices.length}</span> : null}
        </div>
        <label className="relative block w-full">
          <span className="sr-only">Search services</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <GHCSearchField value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search services" className="h-11 w-full min-w-0 rounded-xl border border-[var(--gh-ref-line)] bg-muted/35 pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:bg-card focus:outline-none focus-visible:ring-2 focus-visible:ring-primary" autoComplete="off" enterKeyHint="search" />
        </label>
        {activeCategory && isSearching ? <button type="button" onClick={() => { setActiveCategory(null); setQuery("") }} className="self-start text-xs font-semibold text-primary">Clear search and browse all categories</button> : null}
      </header>

      <div ref={listRef} className="gh-ecosystem-scroll min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scrollbar-hide" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))" }}>
        {showFolders ? (
          <section className="mx-auto w-full max-w-[90rem] px-3 pb-6 pt-4 sm:px-5 sm:pt-5" aria-label="Service categories">
            <div className="gh-ecosystem-hero mb-5 overflow-hidden rounded-[1.7rem] p-5 sm:p-7">
              <div className="relative z-[1] max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/90">
                  <Sparkles size={12} aria-hidden /> One connected ecosystem
                </span>
                <h2 className="mt-3 text-[clamp(1.45rem,5vw,2.4rem)] font-black leading-[1.05] tracking-[-0.045em] text-white">Everything you need to move forward.</h2>
                <p className="mt-2 max-w-lg text-xs leading-5 text-white/75 sm:text-sm">Discover people, useful services, opportunities and trusted ways to participate across GreenHaven.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold text-white/90">{SERVICE_CATEGORIES.length} spaces to explore</span>
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold text-white/90">{filtered.filter((service) => isInteractiveStatus(service.status)).length} available services</span>
                </div>
              </div>
              <div className="gh-ecosystem-orbit" aria-hidden="true"><span /><span /><span /></div>
            </div>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold tracking-tight text-foreground">Browse categories</h2>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Choose a section to explore</p>
              </div>
              <span className="text-[10px] font-semibold text-muted-foreground">{categoryCards.length} sections</span>
            </div>
            <div className={CATEGORY_GRID}>
              {categoryCards.map(({ category, services, activeCount, preview }) => (
                <CategoryCard key={category.id} category={category} count={services.length} activeCount={activeCount} preview={preview} onClick={() => { setActiveCategory(category.id); setQuery(""); setFocusId(null) }} />
              ))}
            </div>
          </section>
        ) : (
          <div className="mx-auto w-full max-w-[90rem] space-y-5 px-3 pb-6 pt-4 sm:px-5 sm:pt-5">
            {isSearching ? <p className="text-[11px] font-medium text-muted-foreground" role="status">{categoryServices.length} result{categoryServices.length === 1 ? "" : "s"}</p> : null}
            {servicesByCategory.map((category) => (
              <section key={category.id} aria-labelledby={`eco-cat-${category.id}`}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 id={`eco-cat-${category.id}`} className="text-sm font-bold tracking-tight text-foreground">{category.label}</h2>
                  {!activeCategory ? <button type="button" onClick={() => setActiveCategory(category.id)} className="text-[10px] font-bold text-primary">View all</button> : null}
                </div>
                <div className={SERVICE_GRID}>
                  {category.services.map((service) => <ServiceCard key={service.id} service={service} highlighted={focusId === service.id} onSelect={handleSelect} />)}
                </div>
              </section>
            ))}
            {servicesByCategory.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center" role="status">
                <Search size={22} className="text-muted-foreground" aria-hidden />
                <p className="text-[13px] font-semibold text-foreground">No services found</p>
                <p className="max-w-xs text-[12px] text-muted-foreground">Try another search or browse the categories.</p>
                <button type="button" onClick={() => { setQuery(""); setActiveCategory(null) }} className="mt-2 min-h-11 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Browse categories</button>
              </div>
            ) : null}
            {activeCategory ? <button type="button" onClick={() => { setActiveCategory(null); setQuery("") }} className="min-h-11 w-full rounded-xl border border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] text-sm font-semibold text-foreground">Back to all categories</button> : null}
          </div>
        )}
      </div>
    </div>
  )
}

export function resolveEcosystemFocus(detail: unknown): string | null {
  if (!detail || typeof detail !== "object") return null
  const focus = (detail as { focus?: unknown }).focus
  if (typeof focus !== "string" || !focus.trim()) return null
  const id = focus.trim().toLowerCase()
  if (getServiceById(id)) return id
  if (id === "market" || id === "shop") return "marketplace"
  return id
}
