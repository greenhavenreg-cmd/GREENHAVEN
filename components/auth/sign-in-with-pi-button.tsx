"use client"

import { useState } from "react"
import { Fingerprint } from "lucide-react"
import { getPiClientId } from "@/lib/pi-env"
import { startPiSignIn } from "@/lib/pi-oauth-client"
import { isPiBrowserRuntime, markPiBrowserRuntime } from "@/lib/pi-native"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { isPiSandboxFrame } from "@/lib/pi-runtime"

type Props = {
  className?: string
  label?: string
}

/**
 * Official Pi Sign-in entry.
 * Inside Pi Browser: trigger SDK re-auth (OAuth-in-webview is often blocked by Pi).
 * In ordinary browsers: OAuth implicit flow.
 */
export function SignInWithPiButton({
  className,
  label = "Sign in",
}: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempted, setAttempted] = useState(false)
  const configured = Boolean(getPiClientId())
  const inPiRuntime = isPiBrowserRuntime() || isPiSandboxFrame()
  const { reinitialize } = usePiAuth()

  const onClick = async () => {
    if (busy) return
    setError(null)
    setAttempted(true)
    setBusy(true)
    try {
      // Pi Browser: OAuth redirect pages often reject in-app WebViews.
      // Prefer the official SDK authenticate path already used by the provider.
      if (typeof window !== "undefined" && (isPiBrowserRuntime() || isPiSandboxFrame())) {
        markPiBrowserRuntime()
        await reinitialize()
        setBusy(false)
        return
      }
      const result = startPiSignIn()
      if (!result.ok) {
        setError(result.error)
        setBusy(false)
      }
      // On OAuth success the page navigates away
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed. Try again.")
      setBusy(false)
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button
        type="button"
        disabled={busy || (!configured && !inPiRuntime)}
        onClick={() => void onClick()}
        aria-busy={busy}
        aria-label={busy ? "Connecting securely" : attempted ? "Try again to sign in" : label}
        className={className || "group flex min-h-[7.25rem] min-w-[8.5rem] flex-col items-center justify-center gap-2 rounded-[1.5rem] px-5 py-3 text-white transition duration-300 hover:bg-white/[0.055] active:scale-[0.97] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80 focus-visible:ring-offset-4 focus-visible:ring-offset-[#06120d]"}
      >
        <span className="relative flex h-[4.35rem] w-[4.35rem] items-center justify-center rounded-full border border-emerald-200/30 bg-[radial-gradient(circle_at_35%_25%,rgba(255,255,255,.16),rgba(16,185,129,.13)_48%,rgba(3,20,13,.92)_100%)] shadow-[inset_0_2px_8px_rgba(255,255,255,.08),0_8px_28px_rgba(0,0,0,.28),0_0_24px_rgba(16,185,129,.12)] ring-1 ring-emerald-300/10 transition duration-300 group-hover:border-emerald-200/55 group-hover:shadow-[inset_0_2px_8px_rgba(255,255,255,.12),0_10px_34px_rgba(0,0,0,.32),0_0_30px_rgba(16,185,129,.2)]" aria-hidden="true">
          <span className="absolute inset-[5px] rounded-full border border-emerald-100/10" />
          {busy ? (
            <svg className="h-7 w-7 animate-spin text-emerald-100" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".22" strokeWidth="1.8"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          ) : (
            <Fingerprint size={31} strokeWidth={1.55} className="text-emerald-100 drop-shadow-[0_0_8px_rgba(110,231,183,.32)] transition duration-300 group-hover:text-emerald-50" />
          )}
          <span className="pointer-events-none absolute -inset-1 rounded-full border border-emerald-300/0 transition duration-500 group-hover:scale-110 group-hover:border-emerald-300/20" />
        </span>
        <span className="text-[14px] font-semibold tracking-[.015em] text-white/90 group-hover:text-white">{busy ? "Connecting…" : attempted ? "Try again" : label}</span>
      </button>
      {error ? (
        <p className="max-w-xs text-center text-[12px] text-rose-200/90" role="alert">
          We couldn’t complete sign-in. Please try again.
        </p>
      ) : null}
    </div>
  )
}
