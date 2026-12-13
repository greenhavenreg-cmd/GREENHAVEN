"use client"

import { ArrowLeft, Bus, Building2, CheckCircle2, Clock3, Compass, Package, Plane, ShieldCheck, Ship, TrainFront } from "lucide-react"

type Kind = "transport" | "hospitality"
type Props = { kind: Kind; onBack: () => void }

type Capability = { title: string; description: string; icon: typeof Bus }

const TRANSPORT: Capability[] = [
  { title: "Road mobility", description: "Passenger journeys and road transport discovery.", icon: Bus },
  { title: "Rail connections", description: "Passenger routes and rail-freight coordination.", icon: TrainFront },
  { title: "Air travel", description: "Flight discovery and travel coordination.", icon: Plane },
  { title: "Sea transport", description: "Ferry, passenger and sea-cargo services.", icon: Ship },
  { title: "Logistics & cargo", description: "Shipment tracking, custody events and delivery proof.", icon: Package },
]

const HOSPITALITY: Capability[] = [
  { title: "Hotels & stays", description: "Explore accommodation once verified inventory is connected.", icon: Building2 },
  { title: "Short & long stays", description: "Compare stay options with clear terms and location details.", icon: Compass },
  { title: "Reservations", description: "Booking and cancellation workflows with explicit confirmation.", icon: CheckCircle2 },
  { title: "Travel experiences", description: "Plan trips and local experiences from trusted providers.", icon: ShieldCheck },
]

export function TransportHospitalityDiscoveryScreen({ kind, onBack }: Props) {
  const isTransport = kind === "transport"
  const capabilities = isTransport ? TRANSPORT : HOSPITALITY
  const Icon = isTransport ? Bus : Building2
  const title = isTransport ? "Transport & Logistics" : "Hospitality & Stays"
  return (
    <div className="gh-discovery-screen flex h-full min-h-0 flex-col overflow-hidden bg-[var(--gh-ref-canvas)] text-foreground" data-gh-module={kind} data-gh-release-status="coming-soon">
      <header className="shrink-0 border-b border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)]/95 px-4 pb-4 pt-[max(.75rem,env(safe-area-inset-top,0px))] backdrop-blur-xl sm:px-6">
        <div className="flex min-h-11 items-center gap-3">
          <button type="button" onClick={onBack} aria-label="Back to services" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--gh-ref-line)] bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft size={18}/></button>
          <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-bold tracking-tight">{title}</h1><p className="mt-0.5 text-xs text-muted-foreground">A clearer, safer service experience is being prepared.</p></div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon size={20}/></span>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 0px))" }}>
        <div className="mx-auto w-full max-w-5xl">
          <section data-gh-hero="service-preview" className="rounded-3xl border border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] p-5 sm:p-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground"><Clock3 size={14}/>Coming soon</span>
            <h2 className="mt-4 max-w-2xl text-2xl font-black leading-tight tracking-tight sm:text-3xl">{isTransport ? "Move people and goods with more confidence." : "Find places to stay with clarity and confidence."}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{isTransport ? "GreenHaven is preparing mobility and logistics journeys with operator verification, transparent trip details, shipment custody and delivery evidence." : "GreenHaven is preparing accommodation discovery and reservations with verified providers, clear pricing and booking status that can be confirmed by the service."}</p>
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[var(--gh-ref-line)] bg-muted/30 p-4"><ShieldCheck className="mt-0.5 shrink-0 text-primary" size={19}/><div><p className="text-sm font-semibold">Availability and booking are not enabled</p><p className="mt-1 text-sm leading-5 text-muted-foreground">Live providers, route or room availability, pricing, payments and confirmations are not connected in this release. No sample inventory is shown and no booking or shipment can be created from this screen.</p></div></div>
          </section>
          <section className="mt-6">
            <div className="mb-3"><h3 className="text-sm font-bold">Planned capabilities</h3><p className="mt-1 text-xs text-muted-foreground">Designed scope, not currently bookable services.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">{capabilities.map(({ title: itemTitle, description, icon: ItemIcon }) => <article key={itemTitle} data-gh-card="planned-capability" className="rounded-2xl border border-[var(--gh-ref-line)] bg-[var(--gh-ref-surface)] p-4"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ItemIcon size={19}/></span><div className="min-w-0"><h4 className="text-sm font-bold">{itemTitle}</h4><p className="mt-1 text-sm leading-5 text-muted-foreground">{description}</p><span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock3 size={12}/>Planned</span></div></div></article>)}</div>
          </section>
        </div>
      </main>
    </div>
  )
}
