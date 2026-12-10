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
    <main className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,#0b2b1d_0%,#07170f_42%,#040a07_100%)] px-6 py-[max(2rem,env(safe-area-inset-top))]">
      <div className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(circle at 50% 40%, rgba(16,185,129,.12), transparent 42%), linear-gradient(145deg, transparent 35%, rgba(212,175,55,.025) 100%)" }} />
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        <BrandLogo onDark size="bar" priority className="!h-9 !max-w-[12rem] opacity-95 drop-shadow-[0_8px_24px_rgba(16,185,129,.16)]" />
        <div className="mt-12 h-px w-12 bg-gradient-to-r from-transparent via-emerald-300/55 to-transparent" />
        <h1 className="mt-7 text-[1.55rem] font-semibold tracking-[-.035em] text-white">Welcome to GreenHaven</h1>
        <p className="mt-2 max-w-[17rem] text-[13px] leading-relaxed text-emerald-50/55">Your space to connect, create and grow.</p>
        <div className="mt-10 flex w-full flex-col items-center">
          <SignInWithPiButton label="Sign in" />
          {allowLocalAuthFallback() ? (
            <button type="button" onClick={continueLocalPreview} className="mt-5 min-h-10 rounded-full px-4 text-[11px] font-medium text-white/45 transition hover:text-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
              Continue in preview
            </button>
          ) : null}
        </div>
      </div>
    </main>
  )
}
