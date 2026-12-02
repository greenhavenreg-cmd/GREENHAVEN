"use client"

/**
 * Soft-lock + PIN setup UI.
 * Protects the local device session after Pi authentication.
 * Does not replace Pi Network identity.
 */

import { useState, useCallback, useEffect, useRef } from "react"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"
import { BrandLogo } from "./brand-logo"
import { useSessionLock } from "@/contexts/session-lock-context"
import { PIN_MAX_LEN, PIN_MIN_LEN } from "@/lib/session-security"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { Lock, ShieldCheck } from "lucide-react"

type Mode = "unlock" | "setup" | "confirm"

export function SessionLockGate({ children }: { children: React.ReactNode }) {
  const {
    isLocked,
    needsPinSetup,
    pinConfigured,
    unlockWithPin,
    configurePin,
    skipPinSetupForNow,
    idleLockMs,
  } = useSessionLock()
  const { reinitialize } = usePiAuth()

  /**
   * CRITICAL: Never unmount children while PIN setup/lock is shown.
   * Unmounting drops GHCProvider/profile state and forced returning users
   * through registration after a successful PIN unlock (e.g. during Pi payment).
   * Keep the tree mounted and overlay the PIN UI instead.
   */
  const showPinSetup = needsPinSetup && !pinConfigured
  const showUnlock = isLocked && !showPinSetup

  return (
    <>
      <div
        className={
          showPinSetup || showUnlock
            ? "pointer-events-none invisible fixed inset-0 -z-10 h-0 w-0 overflow-hidden opacity-0"
            : "contents"
        }
        aria-hidden={showPinSetup || showUnlock}
      >
        {children}
      </div>

      {showPinSetup ? (
        <PinSheet
          mode="setup"
          title="Protect this device"
          subtitle={`Create a ${PIN_MIN_LEN}–${PIN_MAX_LEN} digit PIN. After ${Math.round(idleLockMs / 60000)} min idle we’ll ask for it to unlock this device — not to log you out of Pi. Your Pi account remains the real identity.`}
          primaryLabel="Save PIN"
          onSubmit={async (pin) => {
            const r = await configurePin(pin)
            return r
          }}
          secondaryLabel="Set up later"
          onSecondary={skipPinSetupForNow}
        />
      ) : null}

      {showUnlock ? (
        <PinSheet
          mode="unlock"
          title="Unlock this device"
          subtitle={
            pinConfigured
              ? "Enter your GreenHaven PIN to continue on this phone. You are not logged out — this only unlocks the app, like a banking app lock."
              : "This device was locked for safety. Confirm with Pi Network to continue. Your profile and onboarding stay saved."
          }
          primaryLabel={pinConfigured ? "Unlock device" : "Continue with Pi"}
          onSubmit={async (pin) => {
            if (!pinConfigured) {
              // Re-auth with Pi without wiping identity / onboarding flags
              void reinitialize()
              return { ok: true }
            }
            return unlockWithPin(pin)
          }}
          secondaryLabel="Use Pi instead"
          onSecondary={() => {
            // Do not IdentityService.clear() — preserves onboarded profile after PIN unlock path
            void reinitialize()
          }}
        />
      ) : null}
    </>
  )
}

function PinSheet({
  mode,
  title,
  subtitle,
  primaryLabel,
  onSubmit,
  secondaryLabel,
  onSecondary,
}: {
  mode: Mode | "unlock" | "setup"
  title: string
  subtitle: string
  primaryLabel: string
  onSubmit: (pin: string) => Promise<{ ok: boolean; error?: string }>
  secondaryLabel?: string
  onSecondary?: () => void
}) {
  const [pin, setPin] = useState("")
  const [confirmPin, setConfirmPin] = useState("")
  const [phase, setPhase] = useState<"enter" | "confirm">(
    mode === "setup" ? "enter" : "enter"
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [phase])

  const activePin = phase === "confirm" ? confirmPin : pin
  const setActivePin = phase === "confirm" ? setConfirmPin : setPin

  const submit = useCallback(async () => {
    if (busy) return
    if (mode === "setup" && phase === "enter") {
      if (pin.length < PIN_MIN_LEN) {
        setError(`Use at least ${PIN_MIN_LEN} digits`)
        return
      }
      setPhase("confirm")
      setConfirmPin("")
      return
    }
    if (mode === "setup" && phase === "confirm") {
      if (confirmPin !== pin) {
        setError("PINs do not match. Try again.")
        setPhase("enter")
        setPin("")
        setConfirmPin("")
        return
      }
    }
    const value = mode === "setup" ? pin : activePin
    if (mode === "unlock" && pinConfiguredLengthGuard(value)) {
      /* continue */
    } else if (mode === "unlock" && value.length < PIN_MIN_LEN) {
      setError("Enter your PIN")
      return
    }
    setBusy(true)
    try {
      const result = await onSubmit(value)
      if (!result.ok) {
        setError(result.error || "Failed")
        setPin("")
        setConfirmPin("")
        setPhase("enter")
      }
    } finally {
      setBusy(false)
    }
  }, [busy, mode, phase, pin, confirmPin, activePin, onSubmit])

  // Auto-submit unlock when max length reached
  useEffect(() => {
    if (mode === "unlock" && pin.length >= PIN_MIN_LEN && pin.length === PIN_MAX_LEN) {
      void submit()
    }
  }, [pin, mode]) // eslint-disable-line react-hooks/exhaustive-deps

  const dialogRef = useDialogA11y<HTMLDivElement>(true)

  return (
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="gh-pin-sheet-title" className="relative flex min-h-dvh flex-col items-center justify-center overflow-y-auto overscroll-contain bg-[#050a08] px-6 py-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.14)_0%,transparent_60%)]" />
      <div className="relative z-10 my-auto flex w-full max-w-sm flex-col items-center text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30">
          {mode === "setup" ? <ShieldCheck size={28} /> : <Lock size={28} />}
        </div>
        <BrandLogo onDark size="bar" className="mb-4 opacity-90" />
        <h1 id="gh-pin-sheet-title" className="text-xl font-bold tracking-tight text-white">{title}</h1>
        <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-white/50">{subtitle}</p>
        {mode === "setup" && phase === "confirm" ? (
          <p className="mt-2 text-[12px] font-semibold text-emerald-300/90">Confirm your PIN</p>
        ) : null}

        {/* Native device input: the operating system supplies the only keyboard. */}
        <label htmlFor="gh-device-pin" className="mt-8 block w-full text-left text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">
          {mode === "setup" && phase === "confirm" ? "Confirm device PIN" : mode === "setup" ? "Create device PIN" : "Device PIN"}
        </label>
        <input
          id="gh-device-pin"
          ref={inputRef}
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          pattern="[0-9]*"
          minLength={PIN_MIN_LEN}
          maxLength={PIN_MAX_LEN}
          value={activePin}
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9]/g, "").slice(0, PIN_MAX_LEN)
            setError(null)
            setActivePin(v)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              void submit()
            }
          }}
          className="mt-2 h-14 w-full rounded-2xl border border-white/15 bg-white/[0.07] px-4 text-center text-xl font-semibold tracking-[0.55em] text-white outline-none transition placeholder:tracking-normal placeholder:text-white/25 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
          placeholder={`Enter ${PIN_MIN_LEN}–${PIN_MAX_LEN} digits`}
          aria-label="Device PIN"
          aria-describedby="gh-device-pin-hint"
          aria-invalid={Boolean(error)}
          required
        />

        {error ? (
          <p className="mt-4 text-[13px] font-medium text-rose-300" role="alert">
            {error}
          </p>
        ) : (
          <p id="gh-device-pin-hint" className="mt-4 text-[11px] text-white/35">Use your phone keyboard · digits only · stays on this device</p>
        )}


        <button
          type="button"
          disabled={busy}
          onClick={() => void submit()}
          className="mt-6 w-full rounded-full bg-emerald-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/30 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          {busy ? "Please wait…" : primaryLabel}
        </button>

        {secondaryLabel && onSecondary ? (
          <button
            type="button"
            onClick={onSecondary}
            className="mt-3 text-[12px] font-semibold text-white/45 hover:text-white/70"
          >
            {secondaryLabel}
          </button>
        ) : null}
      </div>
    </div>
  )
}

function pinConfiguredLengthGuard(_pin: string) {
  return true
}
