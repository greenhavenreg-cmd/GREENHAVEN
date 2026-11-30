"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight, Compass, MessageCircle, Sparkles, Users, X } from "lucide-react"
import { BrandLogo } from "@/components/ghc/brand-logo"

/** A quiet, per-account daily welcome shown only after the authenticated Home screen is reached. */
export function DailyWelcomeMoment({
  active,
  userId,
  displayName,
}: {
  active: boolean
  userId: string
  displayName?: string | null
}) {
  const [open, setOpen] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    setOpen(false)
    if (!active || !userId || userId === "anonymous" || userId === "current-user") return
    const now = new Date()
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
    const key = `ghc:daily-welcome:${userId}`
    try {
      if (window.localStorage.getItem(key) === day) return
      window.localStorage.setItem(key, day)
    } catch {
      // If storage is unavailable, show once for this mounted app session only.
    }
    setOpen(true)
  }, [active, userId])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("ghc:daily-welcome-visibility", { detail: { open } }))
  }, [open])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeButtonRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setOpen(false) }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null
  const firstName = String(displayName || "there").trim().split(/\s+/)[0] || "there"
  const close = () => setOpen(false)

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#06130f]/75 px-5 py-8 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="gh-daily-welcome-title">
      <button type="button" onClick={close} aria-label="Close welcome" className="absolute inset-0 cursor-default" />
      <section className="relative z-[1] w-full max-w-[26rem] overflow-hidden rounded-[2rem] border border-emerald-200/20 bg-[linear-gradient(155deg,#102a20_0%,#071710_58%,#06120e_100%)] p-6 text-white shadow-[0_30px_100px_rgba(0,0,0,.55)] sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />
        <button ref={closeButtonRef} type="button" onClick={close} aria-label="Close welcome" className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/65 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
          <X size={17} />
        </button>
        <div className="relative flex flex-col items-center text-center">
          <BrandLogo onDark size="hero" priority className="!h-28 !max-w-[8rem] drop-shadow-[0_12px_28px_rgba(0,0,0,.3)]" />
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[.24em] text-emerald-300/75">Your space. Your momentum.</p>
          <h2 id="gh-daily-welcome-title" className="mt-2 text-[1.65rem] font-black tracking-[-.04em] text-white">Welcome back, {firstName}.</h2>
          <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-white/65">A place to connect with people, share what matters, discover opportunities and grow together.</p>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-2">
          {[
            { icon: Users, title: "Communities", note: "Find your people" },
            { icon: Compass, title: "Discover", note: "Explore new ideas" },
            { icon: MessageCircle, title: "Conversations", note: "Stay connected" },
            { icon: Sparkles, title: "Opportunities", note: "Build and grow" },
          ].map(({ icon: Icon, title, note }) => (
            <div key={title} className="flex min-h-[4.6rem] items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[.055] px-3 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-300/10 text-emerald-200"><Icon size={17} /></span>
              <span className="min-w-0 text-left"><span className="block text-[11px] font-bold text-white">{title}</span><span className="mt-0.5 block text-[10px] text-white/50">{note}</span></span>
            </div>
          ))}
        </div>
        <button type="button" onClick={close} className="relative mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 text-[13px] font-extrabold text-[#062015] shadow-[0_10px_28px_rgba(16,185,129,.2)] transition hover:bg-emerald-300 active:scale-[.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#071710]">
          Explore GreenHaven <ArrowRight size={16} />
        </button>
        <p className="relative mt-3 text-center text-[10px] text-white/35">A fresh welcome, once each day.</p>
      </section>
    </div>
  )
}
