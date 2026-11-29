"use client"

import { BrandLogo } from "@/components/ghc/brand-logo"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { allowLocalAuthFallback } from "@/lib/system-config"
import { SignInWithPiButton } from "@/components/auth/sign-in-with-pi-button"
import { isPiBrowserRuntime, markPiBrowserRuntime } from "@/lib/pi-native"

/** Neutral sign-in presentation. Authentication provider and verification remain behind this UI. */
export function AuthLoadingScreen() {
  const { continueLocalPreview } = usePiAuth()
  // Preserve the existing runtime hint used by the authentication bridge.
  if (typeof window !== "undefined" && isPiBrowserRuntime()) {
    try { markPiBrowserRuntime() } catch { /* best effort runtime hint */ }
  }

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#050a08] px-6 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.16)_0%,transparent_60%)]" />
      <div className="pointer-events-none absolute -left-16 top-20 h-56 w-56 rounded-full bg-emerald-500/15 blur-[90px]" />
      <div className="pointer-events-none absolute -right-12 bottom-24 h-48 w-48 rounded-full bg-teal-400/10 blur-[80px]" />
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        <div className="relative mb-7">
          <div className="absolute inset-0 scale-110 rounded-full bg-emerald-400/20 blur-3xl" />
          <BrandLogo onDark size="hero" priority className="relative drop-shadow-[0_0_40px_rgba(16,185,129,0.32)]" />
        </div>
        <p className="text-[10px] font-bold uppercase tracking-[.24em] text-emerald-300/75">Connect. Create. Grow.</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">Welcome to GreenHaven</h1>
        <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-white/65">Your community, creativity and opportunities are ready. Sign in securely to continue.</p>
        <div className="mt-7 flex w-full flex-col items-center gap-3">
          <SignInWithPiButton label="Sign in" />
          {allowLocalAuthFallback() ? (
            <button type="button" onClick={continueLocalPreview} className="min-h-10 rounded-full px-4 text-[11px] font-semibold text-white/55 transition hover:bg-white/5 hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
              Continue in preview
            </button>
          ) : null}
        </div>
        <p className="mt-5 text-[10px] text-white/35">A place to belong, share and move forward.</p>
      </div>
    </main>
  )
}
